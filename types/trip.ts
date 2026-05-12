export type DutyStatus = 'off_duty' | 'sleeper_berth' | 'driving' | 'on_duty_not_driving'
export type StopType = 'pickup' | 'dropoff' | 'fuel' | 'restart'

export interface TripEvent {
  status: DutyStatus
  start_time: number
  end_time: number
  duration: number
  location: string
  notes: string
}

export interface DayTotals {
  off_duty: number
  sleeper_berth: number
  driving: number
  on_duty_not_driving: number
}

export interface TripDay {
  day: number
  date_offset: number
  events: TripEvent[]
  totals: DayTotals
}

export interface TripStop {
  type: StopType
  location: string
  arrival_day: number
  arrival_time: number
}

export interface TripRoute {
  polyline: [number, number][]
  origin_coords: [number, number]
  destination_coords: [number, number]
}

export interface TripData {
  route: TripRoute
  stops: TripStop[]
  days: TripDay[]
}
