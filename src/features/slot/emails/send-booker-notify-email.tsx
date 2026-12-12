import { getLocale } from "next-intl/server"
import { EmailType } from "@/features/email-content/definitions"
import { sendSystemEmail } from "@/features/email-content/emails/send-system-email"
import { mybookingCancelPath, mybookingsPath } from "@/paths"
import { getBaseUrl } from "@/utils/url"
import { BookerAddressData, SlotLabel, SlotMajorUpdate, SlotStudioCancelAction } from "../actions/notify-bookers"

type sendBookerNotifyEmailArgs = {
  slotLabel: SlotLabel
  bookerAddressData: BookerAddressData
  majorUpdate?: SlotMajorUpdate
  studioCancelAction?: SlotStudioCancelAction
  organizationId?: string
}

export const sendBookerNotifyEmail = async (args: sendBookerNotifyEmailArgs) => {
  const { slotLabel, bookerAddressData, majorUpdate, studioCancelAction, organizationId } = args
  const locale = await getLocale()
  // The server runs in UTC: format in the studio's time zone, e.g. "Donnerstag, 5. August 2027, 10:00–11:30"
  const timeZone = process.env.EMAIL_TIME_ZONE || "Europe/Berlin"
  const dateFormat = new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })
  const timeFormat = new Intl.DateTimeFormat(locale, { timeZone, hour: "2-digit", minute: "2-digit" })
  const formatSlot = (start: Date, end: Date) =>
    `${dateFormat.format(start)}, ${timeFormat.format(start)}–${timeFormat.format(end)}`

  const type: EmailType = studioCancelAction ? "slot-cancelled" : majorUpdate ? "slot-times-changed" : "slot-updated"

  const variables: Record<string, string> = {
    username: bookerAddressData.username,
    courseTitle: slotLabel.courseTitle,
    slotDate: formatSlot(slotLabel.occurDate, slotLabel.endDate),
  }
  if (majorUpdate) {
    variables.newSlotDate = formatSlot(
      majorUpdate.occurDateChange?.newDate ?? slotLabel.occurDate,
      majorUpdate.endDateChange?.newDate ?? slotLabel.endDate,
    )
  }
  if (studioCancelAction) variables.cancelReason = studioCancelAction.reason

  return await sendSystemEmail({
    type,
    to: bookerAddressData.email,
    organizationId,
    locale,
    variables,
    links: {
      myBookingsLink: getBaseUrl() + mybookingsPath(),
      bookingLink: getBaseUrl() + mybookingCancelPath(bookerAddressData.bookingId),
    },
  })
}
