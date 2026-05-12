'use client'

import type { TripEvent, DutyStatus, DayTotals } from '@/types/trip'
import { STATUS } from '@/lib/status'

const GRID = {
  x: 130,
  y: 44,
  width: 790,
  height: 160,
  rowHeight: 40,
}

const SVG_WIDTH = 1000
const SVG_HEIGHT = 220

const hourToX = (hour: number) => GRID.x + (hour / 24) * GRID.width
const rowToY  = (idx: number)  => GRID.y + idx * GRID.rowHeight

const ROWS: { label: string[]; status: DutyStatus }[] = [
  { label: ['Off Duty'],        status: 'off_duty' },
  { label: ['Sleeper', 'Berth'],status: 'sleeper_berth' },
  { label: ['Driving'],         status: 'driving' },
  { label: ['On Duty', '(ND)'], status: 'on_duty_not_driving' },
]

const SPARSE_LABELS: Record<number, string> = {
  0: 'Midnight', 3: '3', 6: '6', 9: '9',
  12: 'Noon', 15: '15', 18: '18', 21: '21', 24: 'Midnight',
}

function fmtTotal(hours: number): string {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  return m > 0 ? `${h}:${m.toString().padStart(2, '0')}` : `${h}:00`
}

interface LogSheetGridProps {
  events: TripEvent[]
  totals: DayTotals
}

export default function LogSheetGrid({ events, totals }: LogSheetGridProps) {
  const filtered = events.filter(e => e.duration > 0)

  return (
    <div className="overflow-x-auto">
      <svg
        width={SVG_WIDTH}
        height={SVG_HEIGHT}
        viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
        style={{ fontFamily: 'monospace', display: 'block' }}
      >
        {/* Alternating row fills */}
        {ROWS.map((_, i) => (
          <rect
            key={`bg-${i}`}
            x={GRID.x} y={rowToY(i)}
            width={GRID.width} height={GRID.rowHeight}
            fill={i % 2 === 0 ? '#F9FAFB' : '#FFFFFF'}
          />
        ))}

        {/* Hour labels — every 3 h */}
        {Object.entries(SPARSE_LABELS).map(([h, label]) => (
          <text
            key={`hl-${h}`}
            x={hourToX(Number(h))} y={GRID.y - 8}
            textAnchor="middle" fontSize="10" fill="#9CA3AF"
          >
            {label}
          </text>
        ))}

        {/* Vertical hour lines + 15-min ticks */}
        {Array.from({ length: 24 * 4 + 1 }, (_, i) => {
          const hour = i / 4
          const x = hourToX(hour)
          const isHour   = i % 4 === 0
          const isBorder = i === 0 || i === 96

          if (isHour) {
            return (
              <line key={`vl-${i}`}
                x1={x} y1={GRID.y} x2={x} y2={GRID.y + GRID.height}
                stroke={isBorder ? '#9CA3AF' : '#E5E7EB'}
                strokeWidth={isBorder ? 1.5 : 0.75}
              />
            )
          }
          return (
            <line key={`tk-${i}`}
              x1={x} y1={GRID.y} x2={x} y2={GRID.y + 8}
              stroke="#E5E7EB" strokeWidth="0.5"
            />
          )
        })}

        {/* Horizontal row dividers */}
        {ROWS.map((_, i) => {
          if (i === 0) return null
          const y = rowToY(i)
          return (
            <line key={`rl-${i}`}
              x1={GRID.x} y1={y} x2={GRID.x + GRID.width} y2={y}
              stroke="#E5E7EB" strokeWidth="0.75"
            />
          )
        })}

        {/* Outer border */}
        <rect
          x={GRID.x} y={GRID.y}
          width={GRID.width} height={GRID.height}
          fill="none" stroke="#9CA3AF" strokeWidth="1.5"
        />

        {/* Row labels */}
        {ROWS.map((row, i) => {
          const s = STATUS[row.status]
          const midY = rowToY(i) + GRID.rowHeight / 2
          const offsetY = row.label.length > 1 ? midY - 6 : midY + 5
          return (
            <text
              key={`lbl-${i}`}
              x={GRID.x - 8} y={offsetY}
              textAnchor="end" fontSize="11"
              fill={s.color}
            >
              {row.label.map((line, li) => (
                <tspan key={li} x={GRID.x - 8} dy={li === 0 ? 0 : 13}>{line}</tspan>
              ))}
            </text>
          )
        })}

        {/* "Hours" column header */}
        <text x={GRID.x + GRID.width + 8} y={GRID.y - 8} fontSize="10" fill="#9CA3AF">
          Hours
        </text>

        {/* Total hours */}
        {ROWS.map((row, i) => (
          <text
            key={`tot-${i}`}
            x={GRID.x + GRID.width + 8}
            y={rowToY(i) + GRID.rowHeight / 2 + 5}
            fontSize="11" fill={STATUS[row.status].color}
          >
            {fmtTotal(totals[row.status])}
          </text>
        ))}

        {/* Duty status lines */}
        {filtered.map((ev, i) => {
          const rowIndex = ROWS.findIndex(r => r.status === ev.status)
          if (rowIndex === -1) return null

          const x1 = hourToX(ev.start_time)
          const x2 = hourToX(ev.end_time)
          const y  = rowToY(rowIndex) + GRID.rowHeight / 2

          const prev = i > 0 ? filtered[i - 1] : null
          const prevRow = prev ? ROWS.findIndex(r => r.status === prev.status) : -1
          const prevY   = prevRow !== -1 ? rowToY(prevRow) + GRID.rowHeight / 2 : y

          return (
            <g key={`ev-${i}`}>
              {i > 0 && prevRow !== rowIndex && (
                <line
                  x1={x1} y1={prevY} x2={x1} y2={y}
                  stroke="#374151" strokeWidth="1.5"
                />
              )}
              <line
                x1={x1} y1={y} x2={x2} y2={y}
                stroke={STATUS[ev.status].color}
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
