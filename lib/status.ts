import type { DutyStatus } from '@/types/trip'

export const STATUS: Record<DutyStatus, {
  label: string
  color: string   // text / SVG stroke
  bg: string      // card tint
  bar: string     // timeline bar fill
}> = {
  driving: {
    label: 'Driving',
    color: '#16A34A',
    bg: '#F0FDF4',
    bar: '#22C55E',
  },
  on_duty_not_driving: {
    label: 'On Duty',
    color: '#D97706',
    bg: '#FFFBEB',
    bar: '#F59E0B',
  },
  sleeper_berth: {
    label: 'Sleeper',
    color: '#7C3AED',
    bg: '#F5F3FF',
    bar: '#8B5CF6',
  },
  off_duty: {
    label: 'Off Duty',
    color: '#9CA3AF',
    bg: '#F9FAFB',
    bar: '#E5E7EB',
  },
}
