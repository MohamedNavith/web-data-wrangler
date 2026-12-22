import { useId, useState } from 'react'
import { copy } from '../content'
import { tables, type Seat } from '../lib/reservations'
import styles from '../styles/forms.module.css'

export default function FloorMap({ taken, selected, onSelect, showList = true }: {
  taken: Set<number>
  selected?: number | null
  onSelect?: (table: Seat) => void
  showList?: boolean
}) {
  const title = useId()
  const [compactList] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches)
  const name = (table: Seat) => copy.booking.table + ' ' + table.id + ' · ' + table.seats + ' ' + copy.booking.seats
  const state = (table: Seat) => taken.has(table.id) ? 'taken' : table.id === selected ? 'selected' : 'free'
  return (
    <>
      <svg className={styles.floor} viewBox="0 0 606 364" role={onSelect ? 'group' : 'img'} aria-labelledby={title}>
        <title id={title}>{copy.booking.map}</title>
        <text className={styles.roomCue} x="303" y="12" textAnchor="middle">{copy.booking.window}</text>
        <path className={styles.roomOutline} d="M260 338H33V21h540v317H346 M260 338v-14m86 14v-14 M45 113h54m397 0h65M45 231h54m397 0h65" />
        <text className={styles.roomCue} x="303" y="356" textAnchor="middle">{copy.booking.entrance}</text>
        {tables.map((table) => {
          const status = state(table)
          const enabled = Boolean(onSelect) && status !== 'taken'
          return (
            <g key={table.id} className={styles.tableShape} data-state={status}
              transform={'translate(' + table.x + ' ' + (table.y + 3) + ')'}
              role={onSelect ? 'button' : undefined} tabIndex={enabled ? 0 : undefined}
              aria-label={onSelect ? name(table) + ' · ' + copy.booking[status] : undefined}
              aria-pressed={onSelect ? status === 'selected' : undefined}
              aria-disabled={onSelect ? !enabled : undefined}
              onClick={() => { if (enabled) onSelect?.(table) }}
              onKeyDown={(event) => {
                if (enabled && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onSelect?.(table) }
              }}>
              {table.seats === 2 ? <circle r="24" /> : <rect x={table.seats === 4 ? -34 : -54} y="-23" width={table.seats === 4 ? 68 : 108} height="46" rx="7" />}
              <text className={styles.tableNumber} y="-4" textAnchor="middle" dominantBaseline="central">{String(table.id).padStart(2, '0')}</text>
              <text className={styles.tableCap} y="11" textAnchor="middle" dominantBaseline="central">{table.seats}p</text>
            </g>
          )
        })}
      </svg>
      <div className={styles.mapLegend}>
        {(['free', 'selected', 'taken'] as const).filter((item) => item !== 'selected' || onSelect).map((item) =>
          <span data-state={item} key={item}>{copy.booking[item]}</span>)}
      </div>
      {onSelect && showList && (
        <details className={styles.tableList} open={compactList || undefined}>
          <summary>{copy.booking.list}</summary>
          <ul>{tables.map((table) => {
            const status = state(table)
            return <li key={table.id}><button type="button" aria-pressed={status === 'selected'} disabled={status === 'taken'} onClick={() => onSelect(table)}>
              {name(table)} <small>{copy.booking[status]}</small>
            </button></li>
          })}</ul>
        </details>
      )}
    </>
  )
}
