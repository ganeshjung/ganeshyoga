"use server"

import { revalidatePath } from "next/cache"
import { getLocale, getTranslations } from "next-intl/server"
import z from "zod"
import { setCookieByKey } from "@/actions/cookies"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { getAuth } from "@/features/auth/actions/get-auth"
import { redirect } from "@/i18n/navigation"
import { prisma } from "@/lib/prisma"
import { mybookingsPath } from "@/paths"
import { sendWaitlistPromotedEmails } from "../emails/send-waitlist-promoted-emails"
import { getBooking } from "../queries/get-booking"
import { cancelBooking, PromotedBooking } from "../utils/slot-bookings"

export const fromBookedToCancelledState = async (bookingId: string, _actionState: ActionState, formData: FormData) => {
  const t = await getTranslations("fromBookedToCancelledState")

  const { user } = await getAuth()
  if (!user) {
    return toActionState("ERROR", t("ERROR-Not-authorized"), formData)
  }

  // legalNoticeAccepted
  const updateBookingSchema = z.object({
    cancelReason: z.string().min(0).max(1024),
  })

  let promoted: PromotedBooking[] = []
  let slotId = ""
  try {
    const { cancelReason } = updateBookingSchema.parse({
      cancelReason: formData.get("cancelReason"),
    })

    const booking = await getBooking(bookingId)
    if (!booking) {
      return toActionState("ERROR", t("ERROR-Not-authorized"))
    }

    const slot = booking.slot
    if (!slot) {
      return toActionState("ERROR", t("ERROR-Not-authorized"))
    }

    const now = new Date()
    if (!slot.occurDate || slot.occurDate < now) {
      return toActionState("ERROR", t("ERROR-you-cannot-cancel-slot-in-the-past"))
    }

    slotId = slot.id
    // With the slot locked: cancel, then a place that became free goes to the next on the waitlist.
    // Cancelling a waitlist entry only removes it from the waitlist.
    const result = await cancelBooking(prisma, { bookingId, slotId: slot.id, cancelReason })

    if (!result) {
      return toActionState("ERROR", t("ERROR-booking-already-cancelled"))
    }
    promoted = result.promoted
  } catch (error) {
    return fromErrorToActionState(error)
  }

  await sendWaitlistPromotedEmails(slotId, promoted)

  revalidatePath(mybookingsPath())

  await setCookieByKey("toast", t("SUCCESS-Booking-data-updated"))
  return redirect({ href: mybookingsPath(), locale: await getLocale() })
}
