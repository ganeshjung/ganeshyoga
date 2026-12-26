"use server"

import { revalidatePath } from "next/cache"
import { getTranslations } from "next-intl/server"
import { fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect"
import { getBookingsOfSlot } from "@/features/booking/queries/get-bookings-of-slot"
import { prisma } from "@/lib/prisma"
import { slotsGeneratePath } from "@/paths"
import { getPlannerOrRedirect } from "../queries/get-planner-or-redirect"

export const deleteSlot = async (id: string) => {
  await getAuthOrRedirect()
  await getPlannerOrRedirect()

  const t = await getTranslations("deleteSlot")

  const slot = await prisma.slot.findUnique({
    where: { id },
  })

  // TODO: Replace isOwner with isPlanner or hasMembershipRole(roleSet, "PLANNER")
  // if (!slot || !isOwner(user, slot)) {
  if (!slot) {
    return toActionState("ERROR", t("ERROR-Not-authorized"))
  }
  const { allBookings: bookings, actualBookings, waitlistedBookings } = await getBookingsOfSlot(slot.id, null)

  try {
    if (bookings.length === 0) {
      await prisma.slot.delete({
        where: { id },
      })

      revalidatePath(slotsGeneratePath(slot.courseId))
      return toActionState("SUCCESS", t("MESSAGE-Slot-deleted"))
    }

    // waitlist entries count like bookings: the slot has to be cancelled, which notifies them
    if (actualBookings.length === 0 && waitlistedBookings.length === 0) {
      await prisma.slot.update({
        where: { id },
        data: { status: "ARCHIVED" },
      })

      revalidatePath(slotsGeneratePath(slot.courseId))
      return toActionState("SUCCESS", t("MESSAGE-Slot-archived"))
    }

    return toActionState("ERROR", t("ERROR-Slot-has-actual-bookings"))
  } catch (error) {
    return fromErrorToActionState(error)
  }
}
