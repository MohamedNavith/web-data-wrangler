begin;

create table public.tables (
  id integer primary key check (id between 1 and 12),
  seats integer not null check (seats in (2, 4, 6))
);

insert into public.tables (id, seats)
select id, case when id <= 6 then 2 when id <= 10 then 4 else 6 end
from generate_series(1, 12) as id;

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  table_id integer not null references public.tables(id),
  booking_date date not null,
  slot text not null check (slot in ('23:30', '00:30', '01:30')),
  name text not null check (char_length(name) between 2 and 100),
  email text not null check (char_length(email) between 3 and 254),
  guests integer not null check (guests between 1 and 6),
  occasion text check (char_length(occasion) <= 160),
  created_at timestamptz not null default now(),
  constraint bookings_one_table_per_sitting unique (table_id, booking_date, slot)
);

create index bookings_email_date on public.bookings (email, booking_date);
create index bookings_date_created on public.bookings (booking_date, created_at desc);

create table public.seat_status (
  table_id integer not null references public.tables(id),
  booking_date date not null,
  slot text not null check (slot in ('23:30', '00:30', '01:30')),
  primary key (table_id, booking_date, slot)
);

create index seat_status_date_slot on public.seat_status (booking_date, slot);

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.tables enable row level security;
alter table public.bookings enable row level security;
alter table public.seat_status enable row level security;
alter table public.admins enable row level security;

revoke all on public.tables, public.bookings, public.seat_status, public.admins
  from public, anon, authenticated;

grant select on public.tables, public.seat_status to anon, authenticated;
grant select, delete on public.bookings to authenticated;
grant select on public.admins to authenticated;

create policy table_catalog on public.tables for select to anon, authenticated using (true);
create policy public_availability on public.seat_status for select to anon, authenticated using (true);
create policy admin_self on public.admins for select to authenticated using (user_id = (select auth.uid()));
create policy admin_booking_read on public.bookings for select to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())));
create policy admin_booking_delete on public.bookings for delete to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())));

create function public.create_booking(
  p_table_id integer, p_booking_date date, p_slot text, p_name text,
  p_email text, p_guests integer, p_occasion text default null
) returns text language plpgsql security definer set search_path = ''
as $$
declare
  today date := (statement_timestamp() at time zone 'UTC')::date;
  normalized_email text := lower(btrim(p_email));
  guest_name text := btrim(p_name);
  guest_occasion text := nullif(btrim(p_occasion), '');
  capacity integer;
  ticket_code text;
  violated_constraint text;
begin
  if p_booking_date is null or p_booking_date < today or p_booking_date > today + 30 then
    raise exception using errcode = '22023', message = 'invalid_date';
  end if;
  if p_slot is null or p_slot not in ('23:30', '00:30', '01:30') then
    raise exception using errcode = '22023', message = 'invalid_slot';
  end if;
  select table_info.seats into capacity from public.tables as table_info where table_info.id = p_table_id;
  if capacity is null or p_guests is null or p_guests not between 1 and capacity then
    raise exception using errcode = '22023', message = 'invalid_guests';
  end if;
  if guest_name is null or char_length(guest_name) not between 2 and 100
     or normalized_email is null or char_length(normalized_email) > 254
     or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or char_length(guest_occasion) > 160 then
    raise exception using errcode = '22023', message = 'invalid_details';
  end if;

  -- Serialize reservations for the same email and calendar night.
  perform pg_advisory_xact_lock(hashtextextended(normalized_email || ':' || p_booking_date::text, 0));
  if (select count(*) from public.bookings where email = normalized_email and booking_date = p_booking_date) >= 2 then
    raise exception using errcode = 'P0001', message = 'booking_limit';
  end if;

  ticket_code := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.bookings (code, table_id, booking_date, slot, name, email, guests, occasion)
  values (ticket_code, p_table_id, p_booking_date, p_slot, guest_name, normalized_email, p_guests, guest_occasion);
  insert into public.seat_status (table_id, booking_date, slot)
  values (p_table_id, p_booking_date, p_slot);
  return ticket_code;
exception
  when unique_violation then
    get stacked diagnostics violated_constraint = CONSTRAINT_NAME;
    if violated_constraint in ('bookings_one_table_per_sitting', 'seat_status_pkey') then
      raise exception using errcode = '23505', message = 'table_taken';
    end if;
    raise;
end;
$$;

create function public.get_ticket(p_code text)
returns table (code text, table_id integer, booking_date date, slot text, name text, guests integer)
language sql stable security definer set search_path = ''
as $$
  select b.code, b.table_id, b.booking_date, b.slot, b.name, b.guests
  from public.bookings as b
  where length(p_code) = 64 and b.code = p_code;
$$;

create function public.release_booking_seat() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.seat_status
  where table_id = old.table_id and booking_date = old.booking_date and slot = old.slot;
  return old;
end;
$$;
create trigger booking_cancellation after delete on public.bookings
  for each row execute function public.release_booking_seat();

revoke all on function public.create_booking(integer, date, text, text, text, integer, text)
  from public, anon, authenticated;
revoke all on function public.get_ticket(text) from public, anon, authenticated;
revoke all on function public.release_booking_seat() from public, anon, authenticated;
grant execute on function public.create_booking(integer, date, text, text, text, integer, text) to anon, authenticated;
grant execute on function public.get_ticket(text) to anon, authenticated;

-- Realtime distributes only availability, never booking or guest details.
alter publication supabase_realtime add table public.seat_status;
commit;
