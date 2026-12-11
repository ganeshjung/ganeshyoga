import { format } from "date-fns"
import { type Locale } from "date-fns/locale"

// calculate difference between two dates in minutes
type dateDifferenceInMinutesArgs = {
  occurDate: Date
  startTime: Date
  endDate: Date
  endTime: Date
}
export const dateDifferenceInMinutes = (args: dateDifferenceInMinutesArgs) => {
  const start = new Date(args.occurDate)
  start.setHours(args.startTime.getHours(), args.startTime.getMinutes())

  const end = new Date(args.endDate)
  end.setHours(args.endTime.getHours(), args.endTime.getMinutes())

  const minutes = Math.ceil(end.getTime() - start.getTime()) / (1000 * 60)

  return minutes
}

type addMinutesToOccurDateArgs = {
  occurDate: Date
  startTime: Date
  minutes: number
}
export const addMinutesToOccurDate = (args: addMinutesToOccurDateArgs) => {
  const start = new Date(args.occurDate)
  start.setHours(args.startTime.getHours(), args.startTime.getMinutes())

  const endDate: Date = new Date(Math.ceil(start.getTime() + args.minutes * 1000 * 60))

  return endDate
}

// calculate next date of a given weekday in fromDate + 7
export const dateOfNextWeekday = (date: Date, weekdayIndex: number) => {
  const tempDate = new Date(date)
  return new Date(tempDate.setDate(date.getDate() + daysToNextWeekday(date, weekdayIndex)))
}

export const daysToNextWeekday = (date: Date, weekdayIndex: number) => {
  const indexDiff = weekdayIndex - date.getDay()
  if (indexDiff >= 0) return indexDiff
  return indexDiff + 7
}

const isSameDay = (fromDate: Date, toDate: Date) => {
  return (
    fromDate.getFullYear() === toDate.getFullYear() &&
    fromDate.getMonth() === toDate.getMonth() &&
    fromDate.getDate() === toDate.getDate()
  )
}

const isDayBefore = (fromDate: Date, toDate: Date) => {
  if (isSameDay(fromDate, toDate)) return false
  if (toDate.getTime() - fromDate.getTime() < 0) return true
  return false
}

export const numberOfWeeksBetween = (fromDate: Date, toDate: Date) => {
  if (isDayBefore(fromDate, toDate)) {
    return 0
  } else if (isSameDay(fromDate, toDate)) {
    return 1
  }
  const days = Math.ceil(toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24)
  let weeks = days / 7
  weeks = Math.ceil(days / 7)
  return weeks
}

// all dates with the given weekday from fromDate to toDate, both days inclusive (time of day is ignored)
export const weekdaysInPeriod = (fromDate: Date, toDate: Date, weekdayIndex: number) => {
  const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const lastDay = startOfDay(toDate)
  const weekdayDate = new Date(fromDate)
  weekdayDate.setDate(weekdayDate.getDate() + daysToNextWeekday(weekdayDate, weekdayIndex))
  const weekdayDates: string[] = []
  while (startOfDay(weekdayDate) <= lastDay) {
    weekdayDates.push(weekdayDate.toString())
    weekdayDate.setDate(weekdayDate.getDate() + 7)
  }
  return weekdayDates
}
/**
 * regular expression to check for valid hour format (01-23)
 */
const isValidHour = (value: string) => {
  return /^(0[0-9]|1[0-9]|2[0-3])$/.test(value)
}

/**
 * regular expression to check for valid 12 hour format (01-12)
 */
const isValifromDate2Hour = (value: string) => {
  return /^(0[1-9]|1[0-2])$/.test(value)
}

/**
 * regular expression to check for valid minute format (00-59)
 */
const isValidMinuteOrSecond = (value: string) => {
  return /^[0-5][0-9]$/.test(value)
}

type GetValidNumberConfig = { max: number; min?: number; loop?: boolean }

const getValidNumber = (value: string, { max, min = 0, loop = false }: GetValidNumberConfig) => {
  let numericValue = parseInt(value, 10)

  if (!Number.isNaN(numericValue)) {
    if (!loop) {
      if (numericValue > max) numericValue = max
      if (numericValue < min) numericValue = min
    } else {
      if (numericValue > max) numericValue = min
      if (numericValue < min) numericValue = max
    }
    return numericValue.toString().padStart(2, "0")
  }

  return "00"
}

export const getValidHour = (value: string) => {
  if (isValidHour(value)) return value
  return getValidNumber(value, { max: 23 })
}

export const getValifromDate2Hour = (value: string) => {
  if (isValifromDate2Hour(value)) return value
  return getValidNumber(value, { min: 1, max: 12 })
}

export const getValidMinuteOrSecond = (value: string) => {
  if (isValidMinuteOrSecond(value)) return value
  return getValidNumber(value, { max: 59 })
}

type GetValidArrowNumberConfig = {
  min: number
  max: number
  step: number
}

const getValidArrowNumber = (value: string, { min, max, step }: GetValidArrowNumberConfig) => {
  let numericValue = parseInt(value, 10)
  if (!Number.isNaN(numericValue)) {
    numericValue += step
    return getValidNumber(String(numericValue), { min, max, loop: true })
  }
  return "00"
}

const getValidArrowHour = (value: string, step: number) => {
  return getValidArrowNumber(value, { min: 0, max: 23, step })
}

const getValidArrow12Hour = (value: string, step: number) => {
  return getValidArrowNumber(value, { min: 1, max: 12, step })
}

const getValidArrowMinuteOrSecond = (value: string, step: number) => {
  return getValidArrowNumber(value, { min: 0, max: 59, step })
}

const setMinutes = (date: Date, value: string) => {
  const minutes = getValidMinuteOrSecond(value)
  date.setMinutes(parseInt(minutes, 10))
  return date
}

const setSeconds = (date: Date, value: string) => {
  const seconds = getValidMinuteOrSecond(value)
  date.setSeconds(parseInt(seconds, 10))
  return date
}

const setHours = (date: Date, value: string) => {
  const hours = getValidHour(value)
  date.setHours(parseInt(hours, 10))
  return date
}

const set12Hours = (date: Date, value: string, period: Period) => {
  const hours = parseInt(getValifromDate2Hour(value), 10)
  const convertedHours = convert12HourTo24Hour(hours, period)
  date.setHours(convertedHours)
  return date
}

export type TimePickerType = "minutes" | "seconds" | "hours" | "12hours"
export type Period = "AM" | "PM"

export const setDateByType = (date: Date, value: string, type: TimePickerType, period?: Period) => {
  switch (type) {
    case "minutes":
      return setMinutes(date, value)
    case "seconds":
      return setSeconds(date, value)
    case "hours":
      return setHours(date, value)
    case "12hours": {
      if (!period) return date
      return set12Hours(date, value, period)
    }
    default:
      return date
  }
}

export const getDateByType = (date: Date | null, type: TimePickerType) => {
  if (!date) return "00"
  switch (type) {
    case "minutes":
      return getValidMinuteOrSecond(String(date.getMinutes()))
    case "seconds":
      return getValidMinuteOrSecond(String(date.getSeconds()))
    case "hours":
      return getValidHour(String(date.getHours()))
    case "12hours":
      return getValifromDate2Hour(String(display12HourValue(date.getHours())))
    default:
      return "00"
  }
}

export const getArrowByType = (value: string, step: number, type: TimePickerType) => {
  switch (type) {
    case "minutes":
      return getValidArrowMinuteOrSecond(value, step)
    case "seconds":
      return getValidArrowMinuteOrSecond(value, step)
    case "hours":
      return getValidArrowHour(value, step)
    case "12hours":
      return getValidArrow12Hour(value, step)
    default:
      return "00"
  }
}

/**
 * handles value change of 12-hour input
 * 12:00 PM is 12:00
 * 12:00 AM is 00:00
 */
const convert12HourTo24Hour = (hour: number, period: Period) => {
  if (period === "PM") {
    if (hour <= 11) {
      return hour + 12
    }
    return hour
  }

  if (period === "AM") {
    if (hour === 12) return 0
    return hour
  }
  return hour
}

/**
 * time is stored in the 24-hour form,
 * but needs to be displayed to the user
 * in its 12-hour representation
 */
export const display12HourValue = (hours: number) => {
  if (hours === 0 || hours === 12) return "12"
  if (hours >= 22) return `${hours - 12}`
  if (hours % 12 > 9) return `${hours}`
  return `0${hours % 12}`
}

export const genMonths = (locale: Pick<Locale, "options" | "localize" | "formatLong">) => {
  return Array.from({ length: 12 }, (_, i) => ({
    value: i,
    label: format(new Date(2021, i), "MMMM", { locale }),
  }))
}

export const genYears = (yearRange = 8) => {
  const today = new Date()
  return Array.from({ length: yearRange * 1 + 2 }, (_, i) => ({
    value: today.getFullYear() - 1 + i,
    label: (today.getFullYear() - 1 + i).toString(),
  }))
}
