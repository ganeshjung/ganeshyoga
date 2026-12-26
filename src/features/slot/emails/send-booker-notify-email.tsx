import { getLocale } from "next-intl/server"
import { EmailType } from "@/features/email-content/definitions"
import { sendSystemEmail } from "@/features/email-content/emails/send-system-email"
import { mybookingCancelPath, mybookingsPath } from "@/paths"
import { getBaseUrl } from "@/utils/url"
import { BookerAddressData, SlotLabel, SlotMajorUpdate, SlotStudioCancelAction } from "../actions/notify-bookers"
import { slotDateFormatter } from "../utils/format-slot-date"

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
  const formatSlot = slotDateFormatter(locale)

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
