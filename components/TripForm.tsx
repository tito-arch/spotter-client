'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import axios from 'axios'
import type { TripData } from '@/types/trip'

interface TripFormProps {
  onTripPlanned: (data: TripData) => void
}

// ── Nominatim autocomplete ────────────────────────────────────────────────────

interface Suggestion {
  place_id: number
  display_name: string
}

function usePlaceSuggestions(query: string) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)

    const trimmed = query.trim()
    if (trimmed.length < 3) {
      setSuggestions([])
      return
    }

    timerRef.current = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(trimmed)}&limit=6&addressdetails=0`,
          { headers: { 'Accept-Language': 'en' } }
        )
        const data: Suggestion[] = await res.json()
        setSuggestions(data)
      } catch {
        setSuggestions([])
      } finally {
        setLoading(false)
      }
    }, 380)

    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [query])

  return { suggestions, loading }
}

// Trim verbose display names: "Chicago, Cook County, Illinois, United States" → "Chicago, IL, USA"
function shortLabel(display: string): string {
  const parts = display.split(', ')
  if (parts.length <= 3) return display
  // Keep city, state (or country) parts only — last two are often country+code
  return parts.slice(0, 3).join(', ')
}

interface LocationInputProps {
  label: string
  value: string
  onChange: (val: string) => void
  placeholder: string
  required?: boolean
}

function LocationInput({ label, value, onChange, placeholder, required }: LocationInputProps) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const { suggestions, loading } = usePlaceSuggestions(open ? value : '')
  const pick = useCallback(
    (display: string) => {
      onChange(shortLabel(display))
      setOpen(false)
      setActiveIndex(-1)
    },
    [onChange]
  )

  // Close after blur so clicks on dropdown items fire first
  function onBlur() {
    setTimeout(() => setOpen(false), 150)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Tab' || e.key === 'Escape') {
      setOpen(false)
      return
    }
    if (!open || suggestions.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex(i => Math.min(i + 1, suggestions.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      // Only intercept Enter when the user has actively highlighted a row;
      // otherwise fall through and let the form submit normally.
      e.preventDefault()
      pick(suggestions[activeIndex].display_name)
    }
  }

  const showDropdown = open && (loading || suggestions.length > 0)

  return (
    <div className="relative">
      <label className="block text-xs font-semibold text-[#717171] uppercase tracking-widest mb-1.5">
        {label}
      </label>
      <div className="relative">
        {/* Location pin icon */}
        <svg
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
          width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <input
          type="text"
          value={value}
          onChange={e => { onChange(e.target.value); setOpen(true); setActiveIndex(-1) }}
          onFocus={() => setOpen(true)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          required={required}
          autoComplete="off"
          className="w-full border border-[#DDDDDD] rounded-xl pl-9 pr-4 py-3 text-[#222222] text-sm
                     placeholder-[#B0B0B0] focus:outline-none focus:border-[#222222] transition-colors bg-white"
        />
        {/* Spinner */}
        {loading && (
          <svg
            className="animate-spin absolute right-3.5 top-1/2 -translate-y-1/2 text-[#B0B0B0]"
            width="14" height="14" viewBox="0 0 24 24" fill="none"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
        )}
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <div
          className="absolute z-50 w-full mt-1.5 bg-white rounded-xl shadow-xl border border-[#EEEEEE]
                     overflow-hidden"
        >
          {loading && suggestions.length === 0 ? (
            <div className="px-4 py-3 text-xs text-[#B0B0B0]">Searching…</div>
          ) : (
            <ul role="listbox">
              {suggestions.map((s, i) => (
                <li
                  key={s.place_id}
                  role="option"
                  aria-selected={i === activeIndex}
                  onMouseDown={() => pick(s.display_name)}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={`flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors ${
                    i === activeIndex ? 'bg-[#F7F7F7]' : 'hover:bg-[#F7F7F7]'
                  } ${i > 0 ? 'border-t border-[#F3F4F6]' : ''}`}
                >
                  <svg
                    className="shrink-0 mt-0.5 text-[#9CA3AF]"
                    width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <div>
                    <div className="text-sm font-medium text-[#222222] leading-tight">
                      {shortLabel(s.display_name)}
                    </div>
                    {s.display_name.split(', ').length > 3 && (
                      <div className="text-xs text-[#9CA3AF] mt-0.5 leading-tight truncate max-w-xs">
                        {s.display_name}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main form ─────────────────────────────────────────────────────────────────

export default function TripForm({ onTripPlanned }: TripFormProps) {
  const [form, setForm] = useState({
    current_location: '',
    pickup_location: '',
    dropoff_location: '',
    current_cycle_used: 0,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await axios.post('/api/trips/plan', form)
      onTripPlanned(res.data)
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response) {
        const status = err.response.status
        if (status === 502) {
          setError('Backend is unreachable (502). Make sure the server is running.')
        } else if (status === 500) {
          setError('Something went wrong on the server (500).')
        } else {
          const detail = err.response.data?.detail || err.response.statusText
          setError(`Error ${status}: ${detail}`)
        }
      } else {
        setError('Network error — could not reach the server.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-[#DDDDDD] shadow-sm overflow-hidden"
    >
      <div className="px-8 pt-8 pb-2">
        <h2 className="text-2xl font-bold text-[#222222] tracking-tight">Where to?</h2>
        <p className="text-sm text-[#717171] mt-1">
          Enter your route to generate compliant ELD logs.
        </p>
      </div>

      {error && (
        <div className="mx-8 mt-5 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="px-8 py-6 space-y-5">
        <LocationInput
          label="Current location"
          value={form.current_location}
          onChange={v => setForm(f => ({ ...f, current_location: v }))}
          placeholder="e.g. Chicago, IL"
          required
        />

        <div className="flex flex-col gap-1">
          <LocationInput
            label="Pickup location"
            value={form.pickup_location}
            onChange={v => setForm(f => ({ ...f, pickup_location: v }))}
            placeholder="e.g. Detroit, MI"
            required
          />
          <LocationInput
            label="Dropoff location"
            value={form.dropoff_location}
            onChange={v => setForm(f => ({ ...f, dropoff_location: v }))}
            placeholder="e.g. New York, NY"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#717171] uppercase tracking-widest mb-1.5">
            Cycle hours used
          </label>
          <input
            type="number"
            min={0}
            max={70}
            step={0.5}
            value={form.current_cycle_used}
            onChange={e =>
              setForm(f => ({ ...f, current_cycle_used: parseFloat(e.target.value) || 0 }))
            }
            required
            className="w-full border border-[#DDDDDD] rounded-xl px-4 py-3 text-[#222222] text-sm
                       placeholder-[#B0B0B0] focus:outline-none focus:border-[#222222] transition-colors bg-white"
          />
          <p className="mt-1 text-xs text-[#B0B0B0]">
            Hours on duty in current 70-hr / 8-day cycle (0 – 70)
          </p>
        </div>
      </div>

      <div className="px-8 pb-8">
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#222222] text-white py-3.5 rounded-xl font-semibold text-sm
                     hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed
                     flex items-center justify-center gap-2 transition-colors"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Planning route…
            </>
          ) : (
            <>
              Plan Route
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </>
          )}
        </button>
      </div>
    </form>
  )
}
