import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, ChevronDown } from 'lucide-react'
import { dateKey, spending, money, currencySymbol, type Entry } from './data'

export default function Chart({
  entries,
  currency = 'USD',
}: {
  entries: Entry[]
  currency?: string
}) {
  const sym = currencySymbol(currency)
  const [range, setRange] = useState(7),
    [active, hover] = useState<number | null>(null)
  const days = new Map<string, number>()
  for (const e of entries) days.set(e.date, (days.get(e.date) || 0) + spending(e))
  const values = Array.from(
    { length: range * 2 },
    (_, i) => days.get(dateKey(i - range * 2 + 1)) || 0,
  )
  const data = values.slice(range)
  const sum = (v: number[]) => v.reduce((a, b) => a + b, 0)
  const total = sum(data),
    previous = sum(values) - total
  const change = previous ? Math.round(((total - previous) / previous) * 1000) / 10 : 0
  const tick = Math.max(1, Math.ceil(Math.max(...data) / 400 / 5) * 5)
  const points = data.map((v, i) => [(i * 420) / (range - 1), 132 - (v / tick) * 0.33])
  let d = 'M' + points[0].join(' ')
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i],
      [x0, y0] = points[i - 1]
    const half = (x - x0) * 0.43
    d += ' C' + [x0 + half, y0, x - half, y, x, y].join(' ')
  }
  const current = active ?? range - 1
  const labels =
    range === 7
      ? [0, 1, 2, 3, 4, 5, 6]
      : Array.from({ length: 6 }, (_, i) => Math.round(((range - 1) * i) / 5))
  const label = (i: number, short: boolean) =>
    new Date(dateKey(i - range + 1) + 'T12:00').toLocaleDateString(
      'en-US',
      short && range === 7 ? { weekday: 'short' } : { month: 'short', day: 'numeric' },
    )
  return (
    <section className="chart panel">
      <div className="row">
        <h2>My spending</h2>
        <label className="range">
          Last {range} days <ChevronDown size={14} />
          <select
            aria-label="Spending period"
            value={range}
            onChange={(e) => {
              hover(null)
              setRange(+e.target.value)
            }}
          >
            {[7, 14, 30].map((n) => (
              <option value={n} key={n}>
                Last {n} days
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="chartAmount">{money(total, currency)}</div>
      <div className="caption">
        {!!previous && (
          <strong className={change <= 0 ? 'positive' : 'negative'}>
            {change <= 0 ? <ArrowDownRight size={15} /> : <ArrowUpRight size={15} />}
            {Math.abs(change)}%
          </strong>
        )}{' '}
        {previous ? 'vs previous ' + range + ' days' : 'No spending in prior period'}
      </div>
      <div className="plot">
        {[4, 3, 2, 1, 0].map((n) => (
          <div key={n} className="tick" style={{ top: (4 - n) * 25 + '%' }}>
            <span>
              {sym}
              {tick * n >= 1000 ? +((tick * n) / 1000).toFixed(1) + 'k' : tick * n}
            </span>
          </div>
        ))}
        <svg viewBox="0 0 420 132" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff7435" stopOpacity=".38" />
              <stop offset="100%" stopColor="#ff8530" stopOpacity=".015" />
            </linearGradient>
          </defs>
          <path d={d + ' L420 132H0Z'} fill="url(#fill)" />
          <path
            d={d}
            fill="none"
            stroke="#ff5d1e"
            strokeWidth="3"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {labels.map((i) => (
          <span className="day" key={i} style={{ left: (i * 100) / (range - 1) + '%' }}>
            {label(i, true)}
          </span>
        ))}
        {active != null && (
          <div className="guide" style={{ left: (current * 100) / (range - 1) + '%' }} />
        )}
        <div
          className="dot"
          style={{
            left: (current * 100) / (range - 1) + '%',
            top: points[current][1] / 1.32 + '%',
          }}
        >
          {active != null && (
            <span style={{ transform: 'translateX(-' + (current / (range - 1)) * 100 + '%)' }}>
              {label(current, false)} · {money(data[current], currency)}
            </span>
          )}
        </div>
        <input
          aria-label="Daily spending"
          aria-valuetext={label(current, false) + ' ' + money(data[current], currency)}
          type="range"
          min={0}
          max={range - 1}
          value={current}
          onChange={(e) => hover(+e.target.value)}
          onFocus={() => hover(current)}
          onBlur={() => hover(null)}
          onPointerMove={(e) =>
            hover(
              Math.min(
                range - 1,
                Math.max(
                  0,
                  Math.round(
                    ((range - 1) * (e.clientX - e.currentTarget.getBoundingClientRect().left)) /
                      e.currentTarget.clientWidth,
                  ),
                ),
              ),
            )
          }
          onPointerLeave={() => hover(null)}
        />
      </div>
    </section>
  )
}
