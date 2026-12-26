"use server"

import { revalidatePath } from "next/cache"
import { getLocale, getTranslations } from "next-intl/server"
import z from "zod"
import { setCookieByKey } from "@/actions/cookies"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { getAuth } from "@/features/auth/actions/get-auth"
import { getActiveOrganization } from "@/features/organization/queries/get-active-organization"
import { getSlot } from "@/features/slot/queries/get-slot"
import { redirect } from "@/i18n/navigation"
import { prisma } from "@/lib/prisma"
import { mybookingsPath, slotsPath } from "@/paths"
import { sendWaitlistPromotedEmails } from "../emails/send-waitlist-promoted-emails"
import { bookSlot, PromotedBooking } from "../utils/slot-bookings"

export const createBooking = async (slotId: string, _actionState: ActionState, formData: FormData) => {
  const t = await getTranslations("createBooking")

  const { user } = await getAuth()
  if (!user) {
    return toActionState("ERROR", t("ERROR-Not-authorized"), formData)
  }

  // legalNoticeAccepted
  const createBookingSchema = z.object({
    legalNoticeAccepted: z.coerce.boolean().refine((val) => val === true, {
      message: t("MESSAGE-You-have-to-accept-legal-terms"),
    }),
  })

  let waitlistPosition = 0
  let promoted: PromotedBooking[] = []
  try {
    const { legalNoticeAccepted } = createBookingSchema.parse({
      legalNoticeAccepted: formData.get("legalNoticeAccepted"),
    })

    const slot = await getSlot(slotId)
    const activeOrganization = await getActiveOrganization()

    if (!slot || !activeOrganization) {
      return toActionState("ERROR", t("ERROR-Not-authorized"))
    }

    // Check, if slot is bookable and not yet archivied.
    if (slot.status === "ARCHIVED") {
      return toActionState("ERROR", t("ERROR-Slot-archived"))
    }

    const result = await bookSlot(prisma, {
      slotId: slot.id,
      userId: user.id,
      organizationId: activeOrganization.id,
      legalNoticeAccepted,
    })

    if (!result.ok) {
      return toActionState(
        "ERROR",
        result.alreadyStatus === "WAITLISTED" ? t("ERROR-User-is-already-waitlisted") : t("ERROR-User-is-already-booked"),
      )
    }
    promoted = result.promoted
    waitlistPosition = result.waitlistPosition
  } catch (error) {
    return fromErrorToActionState(error)
  }

  await sendWaitlistPromotedEmails(slotId, promoted)

  revalidatePath(mybookingsPath())
  await setCookieByKey(
    "toast",
    waitlistPosition > 0
      ? t("SUCCESS-Waitlisted", { position: waitlistPosition })
      : t("SUCCESS-Booking-data-created"),
  )
  return redirect({ href: slotsPath(), locale: await getLocale() })
}
