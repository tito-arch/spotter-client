'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import TripForm from './TripForm'
import LogSheet from './LogSheet'
import { STATUS } from '@/lib/status'
import type { TripData } from '@/types/trip'

// Leaflet requires window — never SSR
const MapView = dynamic(() => import('./MapView'), { ssr: false })

// ── Shared nav wordmark ───────────────────────────────────────────────────────

function WordMark() {
  return (
    <span className="text-sm font-bold tracking-tight text-[#222222] select-none">
      ELD
      <span className="text-[#B0B0B0] font-normal"> / trip planner</span>
    </span>
  )
}

// ── Step 1: Form ──────────────────────────────────────────────────────────────

function FormStep({ onTripPlanned }: { onTripPlanned: (d: TripData) => void }) {
  return (
    <div className="min-h-screen bg-[#F7F7F7] flex flex-col font-sans">
      <header className="bg-white border-b border-[#EEEEEE]">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center">
          <WordMark />
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-start px-4 pt-16 pb-20">
        <div className="w-full max-w-md text-center mb-10">
          <h1 className="text-5xl font-extrabold text-[#222222] leading-[1.1] tracking-tight">
            Plan your drive.
          </h1>
          <p className="mt-4 text-base text-[#717171]">
            Enter your route and current cycle hours to generate a fully compliant ELD log.
          </p>
        </div>

        <div className="w-full max-w-md">
          <TripForm onTripPlanned={onTripPlanned} />
        </div>

        <p className="mt-8 text-xs text-[#B0B0B0] text-center max-w-xs leading-relaxed">
          Logs are generated under the 70&#8209;hour&nbsp;/&nbsp;8&#8209;day ruleset
          with mandatory 30&#8209;min rest breaks and 10&#8209;hr off&#8209;duty requirements.
        </p>
      </main>
    </div>
  )
}

// ── Step 2: Results ───────────────────────────────────────────────────────────

type Tab = 'map' | 'logs'

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-5 py-1.5 rounded-full text-sm font-semibold transition-all duration-150 ${
        active
          ? 'bg-[#222222] text-white shadow-sm'
          : 'text-[#717171] hover:text-[#222222]'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}

function MapIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6-10l6-3m0 13l5.447 2.724A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 10m0 3V7" />
    </svg>
  )
}

function LogsIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  )
}

function fmtHoursShort(h: number) {
  const hrs = Math.floor(h)
  const m = Math.round((h - hrs) * 60)
  return m > 0 ? `${hrs}h ${m}m` : `${hrs}h`
}

function ResultsStep({
  tripData,
  onBack,
}: {
  tripData: TripData
  onBack: () => void
}) {
  const [tab, setTab] = useState<Tab>('map')

  // Aggregate totals across all days
  const grandTotals = tripData.days.reduce(
    (acc, day) => {
      acc.driving             += day.totals.driving
      acc.on_duty_not_driving += day.totals.on_duty_not_driving
      acc.sleeper_berth       += day.totals.sleeper_berth
      acc.off_duty            += day.totals.off_duty
      return acc
    },
    { driving: 0, on_duty_not_driving: 0, sleeper_berth: 0, off_duty: 0 }
  )
  const totalOnDuty = grandTotals.driving + grandTotals.on_duty_not_driving

  return (
    /*
     * The outer wrapper is a full-viewport flex column so we can give the
     * map tab exactly the remaining height and prevent it from ever fighting
     * the page scroll.
     */
    <div className="h-screen flex flex-col font-sans overflow-hidden">

      {/* ── Sticky header (nav + tabs + persistent stats) ── */}
      <header className="shrink-0 bg-white border-b border-[#EEEEEE] z-20">
        {/* Row 1: navigation + tab switcher */}
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="flex items-center gap-1.5 text-sm font-semibold text-[#222222] hover:text-black transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              New trip
            </button>
            <span className="w-px h-4 bg-[#EEEEEE]" />
            <WordMark />
          </div>

          <div className="bg-[#F3F4F6] rounded-full p-1 flex items-center gap-0.5">
            <TabButton
              active={tab === 'map'}
              onClick={() => setTab('map')}
              icon={<MapIcon />}
              label="Route Map"
            />
            <TabButton
              active={tab === 'logs'}
              onClick={() => setTab('logs')}
              icon={<LogsIcon />}
              label={`Daily Logs (${tripData.days.length})`}
            />
          </div>
        </div>

        {/* Row 2: trip stats — always visible regardless of active tab */}
        <div className="border-t border-[#F3F4F6]">
          <div className="max-w-5xl mx-auto px-6 py-2 flex items-center gap-5">
            {[
              {
                icon: (
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                ),
                label: `${tripData.days.length} day${tripData.days.length !== 1 ? 's' : ''}`,
              },
              {
                icon: (
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                ),
                label: `${tripData.stops.length} stop${tripData.stops.length !== 1 ? 's' : ''}`,
              },
              {
                icon: (
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ),
                label: `${fmtHoursShort(totalOnDuty)} on duty`,
              },
              {
                icon: (
                  <svg className="w-3.5 h-3.5" fill="none" stroke={STATUS.driving.color} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                ),
                label: `${fmtHoursShort(grandTotals.driving)} driving`,
                color: STATUS.driving.color,
              },
            ].map(({ icon, label, color }) => (
              <div key={label} className="flex items-center gap-1.5">
                <span style={{ color: color ?? '#9CA3AF' }}>{icon}</span>
                <span
                  className="text-xs font-semibold"
                  style={{ color: color ?? '#6B7280' }}
                >
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* ── Tab content — fills remaining viewport exactly ── */}
      <div className="flex-1 min-h-0 overflow-hidden">

        {/* MAP TAB
            The map gets the entire remaining area. No page scroll exists here,
            so map pan/zoom never conflicts with anything. */}
        <div className={`h-full ${tab === 'map' ? 'block' : 'hidden'}`}>
          <MapView route={tripData.route} />
        </div>

        {/* LOGS TAB — its own scrollable column */}
        <div
          className={`h-full overflow-y-auto bg-[#F7F7F7] ${tab === 'logs' ? 'block' : 'hidden'}`}
        >
          {/* Grand-total summary bar */}
          <div className="bg-white border-b border-[#EEEEEE] sticky top-0 z-10">
            <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-0 divide-x divide-[#EEEEEE] overflow-x-auto">
              {(Object.entries(STATUS) as [string, typeof STATUS[keyof typeof STATUS]][]).map(
                ([key, s]) => {
                  const hrs = grandTotals[key as keyof typeof grandTotals]
                  return (
                    <div key={key} className="px-5 first:pl-0 last:pr-0 shrink-0">
                      <div
                        className="text-[10px] font-bold uppercase tracking-widest"
                        style={{ color: hrs > 0 ? s.color : '#D1D5DB' }}
                      >
                        {s.label}
                      </div>
                      <div
                        className="text-lg font-extrabold mt-0.5 font-mono"
                        style={{ color: hrs > 0 ? s.color : '#D1D5DB' }}
                      >
                        {fmtHoursShort(hrs)}
                      </div>
                    </div>
                  )
                }
              )}
            </div>
          </div>

          {/* Day cards */}
          <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
            {tripData.days.map((day, i) => (
              <LogSheet key={day.day ?? i} day={day} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Root ──────────────────────────────────────────────────────────────────────

export default function PlannerPage() {
  const [tripData, setTripData] = useState<TripData | null>(null)

  if (tripData) {
    return <ResultsStep tripData={tripData} onBack={() => setTripData(null)} />
  }

  return <FormStep onTripPlanned={setTripData} />
}
