import { getLocale } from "next-intl/server"
import { sendSystemEmail } from "@/features/email-content/emails/send-system-email"
import { slotDateFormatter } from "@/features/slot/utils/format-slot-date"
import { prisma } from "@/lib/prisma"
import { mybookingCancelPath, mybookingsPath } from "@/paths"
import { getBaseUrl } from "@/utils/url"
import { PromotedBooking } from "../utils/slot-bookings"

// "Du bist von der Warteliste nachgerückt": one email per promoted booking.
// Call after the transaction that promoted them has committed. A failing email
// is logged and does not undo the booking.
export const sendWaitlistPromotedEmails = async (slotId: string, promoted: PromotedBooking[]) => {
  if (promoted.length === 0) return

  const slot = await prisma.slot.findUnique({
    where: { id: slotId },
    include: { course: { select: { title: true, organizationId: true } } },
  })
  if (!slot || !slot.occurDate) return

  const locale = await getLocale()
  const formatSlot = slotDateFormatter(locale)
  const slotDate = formatSlot(slot.occurDate, slot.endDate ?? slot.occurDate)

  await Promise.all(
    promoted.map(async (booking) => {
      try {
        await sendSystemEmail({
          type: "waitlist-promoted",
          to: booking.email,
          organizationId: slot.course.organizationId,
          locale,
          variables: { username: booking.username, courseTitle: slot.course.title, slotDate },
          links: {
            myBookingsLink: getBaseUrl() + mybookingsPath(),
            bookingLink: getBaseUrl() + mybookingCancelPath(booking.bookingId),
          },
        })
      } catch (error) {
        console.error(`sendWaitlistPromotedEmails: booking ${booking.bookingId}`, error)
      }
    }),
  )
}
