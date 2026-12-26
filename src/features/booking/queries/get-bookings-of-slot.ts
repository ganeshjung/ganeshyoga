import { getAuth } from "@/features/auth/actions/get-auth"
import { getActiveOrganization } from "@/features/organization/queries/get-active-organization"
import { prisma } from "@/lib/prisma"
import { hasPlannerRole } from "./has-planer-role"

export const getBookingsOfSlot = async (slotId: string | null | undefined, userId: string | null | undefined) => {
  const { user } = await getAuth()

  // i) user not logged in
  // ii) only userId is allowed to get her bookings
  // iii) only planner is allowed to see all bookings (userId === null) of his organization
  if (!user || (userId && userId !== user.id) || (!userId && !hasPlannerRole(user.id))) {
    return { allBookings: [], actualBookings: [], waitlistedBookings: [] }
  }

  const activeOrganization = await getActiveOrganization()

  if (!userId) {
    userId = undefined
  }

  const where = {
    slotId,
    userId,
    ...(activeOrganization
      ? {
          organizationId: activeOrganization.id,
        }
      : {}),
  }

  const bookings = await prisma.booking.findMany({
    where,
    orderBy: {
      slot: {
        occurDate: "desc",
      },
    },
    include: {
      user: {
        select: {
          username: true,
          email: true,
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
  })

  const now = new Date()
  const actualBookings = bookings.filter((booking) =>
    booking.status === "BOOKED" && (booking.slot && booking.slot.occurDate ? booking.slot.occurDate > now : false)
      ? true
      : false,
  )
  // waitlist of future slots, first come first served
  const waitlistedBookings = bookings
    .filter(
      (booking) =>
        booking.status === "WAITLISTED" && !!booking.slot && !!booking.slot.occurDate && booking.slot.occurDate > now,
    )
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
  return { allBookings: bookings, actualBookings: actualBookings, waitlistedBookings }
}
