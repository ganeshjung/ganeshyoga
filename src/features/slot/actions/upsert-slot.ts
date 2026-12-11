"use server"

import { revalidatePath } from "next/cache"
import { getLocale, getTranslations } from "next-intl/server"
import { z } from "zod"
import { setCookieByKey } from "@/actions/cookies"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect"
import { getInstructor } from "@/features/instructor/queries/get-instructor"
import { getLocation } from "@/features/location/queries/get-location"
import { getActiveOrganization } from "@/features/organization/queries/get-active-organization"
import { redirect } from "@/i18n/navigation"
import { prisma } from "@/lib/prisma"
import { slotsGenerateDailyPath, slotsGenerateWeeklyPath } from "@/paths"
import { getPlannerOrRedirect } from "../queries/get-planner-or-redirect"

export const upsertSlot = async (
  courseId: string,
  id: string | undefined,
  _actionState: ActionState,
  formData: FormData,
) => {
  const { user } = await getAuthOrRedirect()
  await getPlannerOrRedirect()

  const t = await getTranslations("upsertSlot")

  const upsertSlotSchema = z.object({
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
    instructor: z.string(),
    location: z.string(),
  })

  let slot
  try {
    if (id) {
      slot = await prisma.slot.findUnique({
        where: {
          id,
        },
      })

      if (!slot) {
        return toActionState("ERROR", t("ERROR-Not-authorized"))
      }
    }

    const data = upsertSlotSchema.parse({
      content: formData.get("content"),
      startTime: formData.get("startTime"),
      occurDate: formData.get("occurDate"),
      endDate: formData.get("endDate"),
      endTime: formData.get("endTime"),
      lengthInMinutes: formData.get("lengthInMinutes"),
      totalCapacity: formData.get("totalCapacity"),
      instructor: formData.get("instructor"),
      location: formData.get("location"),
    })

    const startTimeDate = new Date(data.startTime)
    const startTimeHours = startTimeDate.getHours()
    const startTimeMinutes = startTimeDate.getMinutes()
    const occurDate = new Date(data.occurDate)
    occurDate.setHours(startTimeHours, startTimeMinutes)

    const endTimeDate = new Date(data.endTime)
    const endTimeHours = endTimeDate.getHours()
    const endTimeMinutes = endTimeDate.getMinutes()
    const endDate = new Date(data.endDate)
    endDate.setHours(endTimeHours, endTimeMinutes)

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
      instructorId,
      locationId,
      userId: user.id,
      courseId,
    }

    slot = await prisma.slot.upsert({
      where: {
        id: id || "",
      },
      update: dbData,
      create: dbData,
      include: {
        user: true,
      },
    })
  } catch (error) {
    return fromErrorToActionState(error, formData)
  }
  revalidatePath(slotsGenerateDailyPath(courseId))

  if (id) {
    revalidatePath(slotsGenerateWeeklyPath(courseId))
    await setCookieByKey("toast", t("MESSAGE-Slot-updated"))
    return redirect({ href: slotsGenerateWeeklyPath(courseId), locale: await getLocale() })
  }
  const actionState = toActionState("SUCCESS", t("SUCCESS-Slot-created"), undefined, { ...slot, isOwner: true })

  return actionState
}
