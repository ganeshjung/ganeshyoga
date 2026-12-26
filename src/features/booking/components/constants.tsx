import { LucideCheckCircle, LucideCircleOff, LucideCircleX, LucideHourglass } from "lucide-react"

export const BOOKING_ICONS = {
  BOOKED: <LucideCheckCircle />,
  WAITLISTED: <LucideHourglass color="#d97706" />,
  CANCELLED: <LucideCircleOff color="#ff2600" />,
  CANCELLED_BY_STUDIO: <LucideCircleX color="#ff2600" />,
}

export const BOOKING_STATUS_LABELS = {
  BOOKED: "booked",
  WAITLISTED: "waitlisted",
  CANCELLED: "cancelled",
  CANCELLED_BY_STUDIO: "cancelled-by-studio",
}
