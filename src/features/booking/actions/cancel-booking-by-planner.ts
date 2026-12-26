"use server"

import { revalidatePath } from "next/cache"
import { getTranslations } from "next-intl/server"
import z from "zod"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { getPlannerOrRedirect } from "@/features/slot/queries/get-planner-or-redirect"
import { prisma } from "@/lib/prisma"
import { slotUpdatePath, updateSchedulePath } from "@/paths"
import { sendWaitlistPromotedEmails } from "../emails/send-waitlist-promoted-emails"
import { cancelBooking, PromotedBooking } from "../utils/slot-bookings"

// A planner cancels a booking or waitlist entry for a participant who cancelled in person.
// Same as a cancellation by the participant (status CANCELLED): a free place goes to the
// next on the waitlist.
export const cancelBookingByPlanner = async (bookingId: string, _actionState: ActionState, formData: FormData) => {
  const { activeMembership } = await getPlannerOrRedirect()
  const t = await getTranslations("cancelBookingByPlanner")

  const schema = z.object({
    cancelReason: z.string().max(1024),
  })

  let promoted: PromotedBooking[] = []
  let slotId = ""
  try {
    const { cancelReason } = schema.parse({ cancelReason: formData.get("cancelReason") ?? "" })

    const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { slot: true } })
    // only bookings of the planner's studio
    if (!booking || !booking.slot || booking.organizationId !== activeMembership.organizationId) {
      return toActionState("ERROR", t("ERROR-Not-authorized"))
    }
    if (!booking.slot.occurDate || booking.slot.occurDate < new Date()) {
      return toActionState("ERROR", t("ERROR-slot-in-the-past"))
    }

    slotId = booking.slot.id
    const result = await cancelBooking(prisma, {
      bookingId,
      slotId,
      cancelReason: cancelReason.trim() || t("default-reason"),
    })
    if (!result) {
      return toActionState("ERROR", t("ERROR-booking-already-cancelled"))
    }
    promoted = result.promoted
  } catch (error) {
    return fromErrorToActionState(error, formData)
  }

  await sendWaitlistPromotedEmails(slotId, promoted)

  revalidatePath(slotUpdatePath(slotId))
  revalidatePath(updateSchedulePath())
  return toActionState(
    "SUCCESS",
    promoted.length > 0
      ? t("SUCCESS-cancelled-promoted", { username: promoted.map((booking) => booking.username).join(", ") })
      : t("SUCCESS-cancelled"),
  )
}
