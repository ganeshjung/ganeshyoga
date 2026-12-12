"use server"

import { getAuth } from "@/features/auth/actions/get-auth"
import { getActiveOrganization } from "@/features/organization/queries/get-active-organization"
import { getSlotPermissions } from "@/features/slot/permissions/get-slot-permissions"
import { ParsedSearchParams } from "@/features/slot/search-params"
import { prisma } from "@/lib/prisma"
import { MIN_DURATION_EVENT_IN_MINUTES } from "../constants"

type GetCourseSlotsOptions = {
  showActiveSlots?: boolean
  showSlotsFromPast?: boolean
}
export const getCourseSlots = async (
  byOrganization: boolean,
  searchParams: ParsedSearchParams,
  options?: GetCourseSlotsOptions,
) => {
  const { showActiveSlots = true, showSlotsFromPast = false } = options ?? {}
  const { user } = await getAuth()

  const activeOrganization = await getActiveOrganization()

  const skip = searchParams.page * searchParams.size
  const take = searchParams.size

  let fromDate: Date

  if (showSlotsFromPast === false) {
    fromDate = new Date()
  } else {
    fromDate = new Date(1, 1, 1970)
  }

  // courseFilterValue may hold several values separated by commas, e.g. "id1,id2"
  const courseFilterValues = searchParams.courseFilterValue
    .split(",")
    .map((value) => value.trim())
    .filter((value) => value.length !== 0)
  const courseFilter = courseFilterValues.length !== 0
  const organizationFilter = searchParams.organizationFilterValue.length !== 0

  const eventsFlag = searchParams.events

  const where = {
    ...(byOrganization && activeOrganization
      ? {
          course: {
            organizationId: activeOrganization?.id,
          },
        }
      : {}),
    ...(!byOrganization && !user && organizationFilter
      ? {
          course: {
            [searchParams.organizationFilterKey]: searchParams.organizationFilterValue,
            title: {
              contains: searchParams.search,
              mode: "insensitive" as const,
            },
          },
        }
      : {}),
    ...(courseFilter ? { [searchParams.courseFilterKey]: { in: courseFilterValues } } : {}),
    occurDate: {
      gt: fromDate,
    },
    ...(eventsFlag
      ? {
          lengthInMinutes: {
            gt: MIN_DURATION_EVENT_IN_MINUTES,
          },
        }
      : {}),
    ...(showActiveSlots ? { status: "ACTIVE" as const } : {}),
  }

  const [slots, count] = await prisma.$transaction([
    prisma.slot.findMany({
      where,
      skip,
      take,
      orderBy: {
        [searchParams.sortKey]: searchParams.sortValue,
      },
      include: {
        user: {
          select: { username: true },
        },
        course: {
          select: { id: true, title: true, organizationId: true },
        },
        instructor: {
          select: { nickName: true },
        },
        location: {
          select: { shortName: true },
        },
      },
    }),
    prisma.slot.count({
      where,
    }),
  ])

  const permissions = await getSlotPermissions({
    organizationId: activeOrganization?.id,
    userId: user?.id,
  })

  return {
    list: slots.map((slot) => ({
      ...slot,
      permissions: {
        canCreateSlot: permissions.canCreateSlot,
        canReadSlot: permissions.canReadSlot,
        canUpdateSlot: permissions.canUpdateSlot,
        canDeleteSlot: permissions.canDeleteSlot,
      },
    })),
    metadata: {
      count,
      hasNextPage: count > skip + take,
    },
  }
}
