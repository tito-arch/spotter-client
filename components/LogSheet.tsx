'use client'

import LogSheetGrid from './LogSheetGrid'
import { STATUS } from '@/lib/status'
import type { TripDay, TripEvent } from '@/types/trip'

interface LogSheetProps {
  day: TripDay
}

function fmt12h(hours: number): string {
  const totalMins = Math.round(hours * 60)
  const hh = Math.floor(totalMins / 60) % 24
  const mm = totalMins % 60
  const period = hh >= 12 ? 'PM' : 'AM'
  const display = hh % 12 === 0 ? 12 : hh % 12
  return `${display}:${mm.toString().padStart(2, '0')} ${period}`
}

function fmtHours(hours: number): string {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

// 24-hour colour bar — each event is a proportional segment
function DayTimeline({ events }: { events: TripEvent[] }) {
  const filtered = events.filter(e => e.duration > 0)
  const total = filtered.reduce((s, e) => s + e.duration, 0) || 24

  return (
    <div className="flex h-2 rounded-full overflow-hidden gap-px bg-[#F3F4F6]">
      {filtered.map((ev, i) => (
        <div
          key={i}
          style={{
            width: `${(ev.duration / total) * 100}%`,
            background: STATUS[ev.status].bar,
          }}
          title={`${STATUS[ev.status].label}: ${fmtHours(ev.duration)}`}
        />
      ))}
    </div>
  )
}

export default function LogSheet({ day }: LogSheetProps) {
  const events     = day.events.filter(e => e.duration > 0)
  const firstLoc   = events[0]?.location ?? '—'
  const lastLoc    = events[events.length - 1]?.location ?? '—'
  const totalOnDuty = day.totals.driving + day.totals.on_duty_not_driving
  const cycleAvail  = Math.max(0, 70 - totalOnDuty)
  const cycleWarn   = cycleAvail < 14

  return (
    <div className="bg-white rounded-2xl border border-[#EEEEEE] shadow-sm overflow-hidden printable-log">

      {/* ── Day header ── */}
      <div className="px-6 pt-5 pb-4 border-b border-[#F3F4F6]">
        <div className="flex items-start justify-between gap-4">
          {/* Left: day number + route */}
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#B0B0B0]">Day</span>
              <span className="text-3xl font-extrabold text-[#222222] leading-none">{day.day}</span>
            </div>
            <div className="mt-1.5 text-xs text-[#9CA3AF] font-mono truncate max-w-xs">
              {firstLoc} → {lastLoc}
            </div>
          </div>

          {/* Right: cycle recap */}
          <div className="text-right shrink-0">
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#B0B0B0]">
              Cycle available
            </div>
            <div
              className={`text-xl font-extrabold mt-0.5 ${
                cycleWarn ? 'text-red-500' : 'text-[#222222]'
              }`}
            >
              {fmtHours(cycleAvail)}
            </div>
            <div className="text-[10px] text-[#B0B0B0] mt-0.5">
              of 70 h / 8-day
            </div>
          </div>
        </div>

        {/* Timeline bar */}
        <div className="mt-4">
          <DayTimeline events={day.events} />
          {/* Legend */}
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {(Object.entries(STATUS) as [string, typeof STATUS[keyof typeof STATUS]][])
              .filter(([key]) => day.totals[key as keyof typeof day.totals] > 0)
              .map(([key, s]) => (
                <div key={key} className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ background: s.bar }}
                  />
                  <span className="text-[10px] text-[#9CA3AF]">
                    {s.label}{' '}
                    <span className="font-semibold text-[#717171]">
                      {fmtHours(day.totals[key as keyof typeof day.totals])}
                    </span>
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* ── Status totals strip ── */}
      <div className="grid grid-cols-4 divide-x divide-[#F3F4F6]">
        {(Object.entries(STATUS) as [string, typeof STATUS[keyof typeof STATUS]][]).map(
          ([key, s]) => {
            const hrs = day.totals[key as keyof typeof day.totals]
            return (
              <div
                key={key}
                className="px-3 py-3 text-center"
                style={{ background: hrs > 0 ? s.bg : '#FAFAFA' }}
              >
                <div
                  className="text-[9px] font-bold uppercase tracking-wider"
                  style={{ color: hrs > 0 ? s.color : '#D1D5DB' }}
                >
                  {s.label}
                </div>
                <div
                  className="text-sm font-bold mt-0.5 font-mono"
                  style={{ color: hrs > 0 ? s.color : '#D1D5DB' }}
                >
                  {fmtHours(hrs)}
                </div>
              </div>
            )
          }
        )}
      </div>

      {/* ── Grid ── */}
      <div className="px-4 py-4 border-t border-b border-[#F3F4F6] bg-[#FAFAFA]">
        <LogSheetGrid events={day.events} totals={day.totals} />
      </div>

      {/* ── Remarks ── */}
      <div className="px-6 py-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-[#D1D5DB] mb-3">
          Remarks
        </div>
        {events.length === 0 ? (
          <p className="text-xs text-[#D1D5DB] italic">No events recorded.</p>
        ) : (
          <div className="space-y-2">
            {events.map((ev, i) => {
              const s = STATUS[ev.status]
              return (
                <div key={i} className="flex items-start gap-3">
                  <div
                    className="mt-0.5 shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide"
                    style={{ background: s.bg, color: s.color }}
                  >
                    {s.label}
                  </div>
                  <div className="text-xs text-[#717171] font-mono pt-0.5">
                    {fmt12h(ev.start_time)}
                  </div>
                  <div className="text-xs text-[#222222] pt-0.5">
                    {ev.location}
                    {ev.notes ? (
                      <span className="text-[#9CA3AF]"> — {ev.notes}</span>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
