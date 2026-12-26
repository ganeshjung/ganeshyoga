import { BookingStatus } from "@prisma/client"
import { getAuth } from "@/features/auth/actions/get-auth"
import { getActiveOrganization } from "@/features/organization/queries/get-active-organization"
import { prisma } from "@/lib/prisma"
import { ParsedSearchParams } from "../search-params"
import { hasPlannerRole } from "./has-planer-role"

export const getBookings = async (
  userId: string | null | undefined,
  byOrganization: boolean,
  searchParams: ParsedSearchParams,
  showBookingsFromPast: boolean = false,
) => {
  const { user } = await getAuth()
  const noBookings = {
    list: [],
    metadata: {
      count: 0,
      hasNextPage: false,
    },
    cancelledCount: 0,
  }
  // user not logged in
  if (!user) {
    return noBookings
  }

  // only userId is allowed to get her bookings
  if (userId && userId !== user.id) {
    return noBookings
  }

  // only planner is allowed to see all bookings (userId === null) of his organization
  if (!userId && !hasPlannerRole(user.id)) {
    return noBookings
  }

  const activeOrganization = await getActiveOrganization()

  let fromDate, toDate: Date
  if (showBookingsFromPast === true) {
    fromDate = new Date(1, 1, 1970)
    toDate = new Date(1, 1, 2099)
  } else {
    fromDate = new Date(searchParams.fromDate)
    toDate = new Date(searchParams.toDate)
  }

  const baseWhere = {
    userId,
    ...(byOrganization && activeOrganization
      ? {
          organizationId: activeOrganization.id,
        }
      : {}),
    slot: {
      occurDate: {
        gt: fromDate,
        lt: toDate,
      },
    },
  }
  // booked and waitlisted bookings are active, the others cancelled
  const activeStatuses = [BookingStatus.BOOKED, BookingStatus.WAITLISTED]
  const where = searchParams.showCancelled ? baseWhere : { ...baseWhere, status: { in: activeStatuses } }
  const cancelledWhere = { ...baseWhere, status: { notIn: activeStatuses } }

  const skip = searchParams.page * searchParams.size
  const take = searchParams.size

  const [bookings, count, cancelledCount] = await prisma.$transaction([
    prisma.booking.findMany({
      where,
      skip,
      take,
      orderBy: {
        slot: {
          [searchParams.sortKey]: searchParams.sortValue,
        },
      },
      include: {
        user: {
          select: {
            username: true,
          },
        },
        slot: {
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
        },
      },
    }),
    prisma.booking.count({
      where,
    }),
    prisma.booking.count({
      where: cancelledWhere,
    }),
  ])

  // position on the waitlist: waitlisted bookings of the same slot created earlier, plus one
  const list = await Promise.all(
    bookings.map(async (booking) => ({
      ...booking,
      waitlistPosition:
        booking.status === BookingStatus.WAITLISTED && booking.slotId
          ? (await prisma.booking.count({
              where: {
                slotId: booking.slotId,
                status: BookingStatus.WAITLISTED,
                createdAt: { lt: booking.createdAt },
              },
            })) + 1
          : undefined,
    })),
  )

  return {
    list,
    metadata: {
      count,
      hasNextPage: count > skip + take,
    },
    // cancelled bookings in the date range, the checkbox is shown only if there are any
    cancelledCount,
  }
}
