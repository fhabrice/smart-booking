export const BOOKING_HORIZON_MONTHS = 24
export const BOOKING_TIMES = Array.from({ length: 35 }, (_, index) => {
  const totalMinutes = 6 * 60 + index * 30
  const hours = Math.floor(totalMinutes / 60).toString().padStart(2, "0")
  const minutes = (totalMinutes % 60).toString().padStart(2, "0")
  return `${hours}:${minutes}`
})

export function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function addMonthsClamped(date: Date, months: number) {
  const targetMonth = date.getMonth() + months
  const lastDay = new Date(date.getFullYear(), targetMonth + 1, 0).getDate()
  return new Date(date.getFullYear(), targetMonth, Math.min(date.getDate(), lastDay))
}

export function localDateKey(date: Date) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function dateFromKey(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day)
}

export function sameLocalDay(left: Date, right: Date) {
  return left.getFullYear() === right.getFullYear()
    && left.getMonth() === right.getMonth()
    && left.getDate() === right.getDate()
}

export function isWithinBookingWindow(date: Date, first: Date, last: Date) {
  const day = startOfLocalDay(date).getTime()
  return day >= startOfLocalDay(first).getTime() && day <= startOfLocalDay(last).getTime()
}

export function calendarMonthDays(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const firstMondayOffset = (first.getDay() + 6) % 7
  const numberOfDays = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  return [
    ...Array.from({ length: firstMondayOffset }, () => null),
    ...Array.from({ length: numberOfDays }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index + 1)),
  ]
}

export function monthIsInWindow(month: Date, first: Date, last: Date) {
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1).getTime()
  const firstMonth = new Date(first.getFullYear(), first.getMonth(), 1).getTime()
  const lastMonth = new Date(last.getFullYear(), last.getMonth(), 1).getTime()
  return monthStart >= firstMonth && monthStart <= lastMonth
}
