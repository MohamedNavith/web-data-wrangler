import { useId } from 'react'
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
  const name = (table: Seat) => copy.booking.table + ' ' + table.id + ' · ' + table.seats + ' ' + copy.booking.seats
  const state = (table: Seat) => taken.has(table.id) ? 'taken' : table.id === selected ? 'selected' : 'free'
  return (
    <>
      <svg className={styles.floor} viewBox="0 0 606 350" role={onSelect ? 'group' : 'img'} aria-labelledby={title}>
        <title id={title}>{copy.booking.map}</title>
        <path className={styles.roomOutline} d="M260 335H33V18h540v317H346 M260 335v-14m86 14v-14 M45 110h54m397 0h65M45 228h54m397 0h65" />
        {tables.map((table) => {
          const status = state(table)
          const enabled = Boolean(onSelect) && status !== 'taken'
          return (
            <g key={table.id} className={styles.tableShape} data-state={status}
              transform={'translate(' + table.x + ' ' + table.y + ')'}
              role={onSelect ? 'button' : undefined} tabIndex={enabled ? 0 : undefined}
              aria-label={onSelect ? name(table) + ' · ' + copy.booking[status] : undefined}
              aria-pressed={onSelect ? status === 'selected' : undefined}
              aria-disabled={onSelect ? !enabled : undefined}
              onClick={() => { if (enabled) onSelect?.(table) }}
              onKeyDown={(event) => {
                if (enabled && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onSelect?.(table) }
              }}>
              {table.seats === 2 ? <circle r="22" /> : <rect x={table.seats === 4 ? -33 : -53} y="-22" width={table.seats === 4 ? 66 : 106} height="44" rx="7" />}
              <text textAnchor="middle" dominantBaseline="central">{String(table.id).padStart(2, '0')}</text>
            </g>
          )
        })}
      </svg>
      <div className={styles.mapLegend}>
        {(['free', 'selected', 'taken'] as const).filter((item) => item !== 'selected' || onSelect).map((item) =>
          <span data-state={item} key={item}>{copy.booking[item]}</span>)}
      </div>
      {onSelect && showList && (
        <details className={styles.tableList}>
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
