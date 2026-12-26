"use server"

import { revalidatePath } from "next/cache"
import { getLocale, getTranslations } from "next-intl/server"
import { z } from "zod"
import { setCookieByKey } from "@/actions/cookies"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { sendWaitlistPromotedEmails } from "@/features/booking/emails/send-waitlist-promoted-emails"
import { getBookingsOfSlot } from "@/features/booking/queries/get-bookings-of-slot"
import { PromotedBooking, updateSlotAndPromote } from "@/features/booking/utils/slot-bookings"
import { getInstructor } from "@/features/instructor/queries/get-instructor"
import { getLocation } from "@/features/location/queries/get-location"
import { getActiveOrganization } from "@/features/organization/queries/get-active-organization"
import { redirect } from "@/i18n/navigation"
import { getLocaleObjByLocaleStr } from "@/lib/date-fns"
import { prisma } from "@/lib/prisma"
import { updateSchedulePath } from "@/paths"
import { getPlannerOrRedirect } from "../queries/get-planner-or-redirect"
import { slotDatesEqual } from "../utils/slot-dates-equal"
import { BookerAddressData, notifyBookers, SlotMajorUpdate } from "./notify-bookers"

export const updateSlot = async (id: string, _actionState: ActionState, formData: FormData) => {
  const { user } = await getPlannerOrRedirect()

  const t = await getTranslations("updateSlot")
  const updateSlotSchema = z.object({
    content: z
      .string()
      .min(0, { message: t("MESSAGE-optional-hint") })
      .max(1024),
    occurDate: z.string(),
    startTime: z.string(),
    endDate: z.string(),
    endTime: z.string(),
    lengthInMinutes: z.coerce.number().positive({ message: t("MESSAGE-minimal-duration-more-than-zero") }),
    totalCapacity: z.coerce.number().positive(),
    // places booked outside the booking system
    reservations: z.coerce.number().int().min(0).max(200),
    instructor: z.string(),
    location: z.string(),
    messageToBookers: z.coerce.boolean(),
  })

  let messageToBookers: boolean
  let promoted: PromotedBooking[] = []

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

    if (!slot || !slot.occurDate || !slot.endDate) {
      return toActionState("ERROR", t("ERROR-Not-authorized"))
    }

    const oldOccurDate = new Date(slot.occurDate)

    const data = updateSlotSchema.parse({
      content: formData.get("content"),
      startTime: formData.get("startTime"),
      occurDate: formData.get("occurDate"),
      endDate: formData.get("endDate"),
      endTime: formData.get("endTime"),
      lengthInMinutes: formData.get("lengthInMinutes"),
      totalCapacity: formData.get("totalCapacity"),
      reservations: formData.get("reservations") ?? 0,
      instructor: formData.get("instructor"),
      location: formData.get("location"),
      messageToBookers: formData.get("messageToBookers"),
    })

    let slotMajorUpdate: SlotMajorUpdate | undefined

    messageToBookers = data.messageToBookers

    const startTimeDate = new Date(data.startTime)
    const startTimeHours = startTimeDate.getHours()
    const startTimeMinutes = startTimeDate.getMinutes()
    const occurDate = new Date(data.occurDate)
    occurDate.setHours(startTimeHours, startTimeMinutes)

    if (!slotDatesEqual(oldOccurDate, occurDate)) {
      slotMajorUpdate = { occurDateChange: { oldDate: oldOccurDate, newDate: occurDate } }
    }

    const endTimeDate = new Date(data.endTime)
    const endTimeHours = endTimeDate.getHours()
    const endTimeMinutes = endTimeDate.getMinutes()
    const endDate = new Date(data.endDate)
    endDate.setHours(endTimeHours, endTimeMinutes)

    const oldEndDate = new Date(slot.endDate)

    if (!slotDatesEqual(oldEndDate, endDate)) {
      slotMajorUpdate = { ...slotMajorUpdate, endDateChange: { oldDate: oldEndDate, newDate: endDate } }
    }

    const organizationId = (await getActiveOrganization())?.id

    if (!organizationId) {
      return toActionState("ERROR", t("ERROR-Not-authorized"))
    }

    // Instructor valid?
    const instructor = await getInstructor(data.instructor)
    const instructorId = !instructor ? null : instructor.id

    // Location valid?
    const location = await getLocation(data.location)
    const locationId = !location ? null : location.id

    const dbData = {
      content: data.content,
      occurDate: new Date(occurDate),
      endDate: new Date(endDate),
      lengthInMinutes: data.lengthInMinutes,
      totalCapacity: data.totalCapacity,
      reservations: data.reservations,
      instructorId,
      locationId,
      userId: user.id,
    }

    // with the slot locked: more capacity or fewer reservations give places to the waitlist
    const result = await updateSlotAndPromote(prisma, id, dbData)
    promoted = result.promoted

    if (messageToBookers) {
      // 1. search for bookers of this slot:
      let bookers: BookerAddressData[] = []
      const { actualBookings } = await getBookingsOfSlot(slot.id, undefined)

      bookers = actualBookings.map((booking) => {
        if (booking.user && booking.user.username && booking.user.email) {
          return { bookingId: booking.id, username: booking.user?.username, email: booking.user?.email }
        } else {
          return { bookingId: "no id", username: "no username", email: "no email" }
        }
      })

      await notifyBookers({
        slotLabel: { courseTitle: slot.course.title, occurDate: oldOccurDate, endDate: oldEndDate },
        bookers: bookers,
        majorUpdate: slotMajorUpdate,
        organizationId: slot.course.organizationId,
      })
    }
  } catch (error) {
    return fromErrorToActionState(error, formData)
  }

  await sendWaitlistPromotedEmails(id, promoted)

  revalidatePath(updateSchedulePath())
  await setCookieByKey("toast", t("MESSAGE-Slot-updated"))
  return redirect({ href: updateSchedulePath(), locale: await getLocale() })
}
