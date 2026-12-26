"use server"

import { revalidatePath } from "next/cache"
import { getLocale, getTranslations } from "next-intl/server"
import z from "zod"
import { setCookieByKey } from "@/actions/cookies"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { getBookingsOfSlot } from "@/features/booking/queries/get-bookings-of-slot"
import { cancelSlotByStudio } from "@/features/booking/utils/slot-bookings"
import { redirect } from "@/i18n/navigation"
import { prisma } from "@/lib/prisma"
import { updateSchedulePath } from "@/paths"
import { getPlannerOrRedirect } from "../queries/get-planner-or-redirect"
import { BookerAddressData, notifyBookers } from "./notify-bookers"

export const deleteAndCancelSlot = async (id: string, _actionState: ActionState, formData: FormData) => {
  await getPlannerOrRedirect()
  const t = await getTranslations("deleteAndCancelSlot")

  const deleteAndCancelSlotSchema = z.object({
    cancelReason: z
      .string()
      .min(3, { message: t("MESSAGE-reason-necessary") })
      .max(1024),
    messageToBookers: z.coerce.boolean(),
  })

  let messageToBookers: boolean

  try {
    const slot = await prisma.slot.findUnique({
      where: {
        id,
      },
      include: {
        course: {
          select: { title: true, organizationId: true },
        },
      },
    })

    if (!slot) {
      return toActionState("ERROR", t("ERROR-Not-authorized"))
    }

    const data = deleteAndCancelSlotSchema.parse({
      cancelReason: formData.get("cancelReason"),
      messageToBookers: formData.get("messageToBookers"),
    })
    messageToBookers = data.messageToBookers

    if (slot.status == "ARCHIVED") {
      return toActionState("SUCCESS", t("SUCCESS-Slot-already-archieved"))
    }

    let bookers: BookerAddressData[] = []
    const { actualBookings, waitlistedBookings } = await getBookingsOfSlot(slot.id, undefined)

    // bookings and waitlist entries are cancelled and notified alike
    bookers = [...actualBookings, ...waitlistedBookings].map((booking) => {
      if (booking.id && booking.user && booking.user.username && booking.user.email) {
        return { bookingId: booking.id, username: booking.user?.username, email: booking.user?.email }
      } else {
        return { bookingId: "no bookingId", username: "no username", email: "no email" }
      }
    })

    // console.log(`in deleteAndCancelSlot(2) bookers=${JSON.stringify(bookers)}`)

    // archived, bookings and waitlist entries cancelled, nobody gets a place
    await cancelSlotByStudio(prisma, slot.id, data.cancelReason)

    if (messageToBookers) {
      await notifyBookers({
        slotLabel: {
          courseTitle: slot.course.title,
          occurDate: slot.occurDate ? slot.occurDate : new Date(),
          endDate: slot.endDate ? slot.endDate : new Date(),
        },
        bookers: bookers,
        studioCancelAction: { reason: data.cancelReason },
        organizationId: slot.course.organizationId,
      })
    }
  } catch (error) {
    return fromErrorToActionState(error, formData)
  }

  revalidatePath(updateSchedulePath())
  await setCookieByKey("toast", t("MESSAGE-Slot-archived-bookings-cancelled"))
  return redirect({ href: updateSchedulePath(), locale: await getLocale() })
}
