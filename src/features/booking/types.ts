import { Prisma } from "@prisma/client"

export type BookingWithMetadata = Prisma.BookingGetPayload<{
  include: {
    user: {
      select: { username: true }
    }
    slot: {
      include: {
        user: {
          select: { username: true }
        }
        course: {
          select: { id: true; title: true; organizationId: true }
        }
        instructor: {
          select: { nickName: true }
        }
        location: {
          select: { shortName: true }
        }
      }
    }
  }
}> & {
  // position on the waitlist (1 = next), only for WAITLISTED bookings in lists that compute it
  waitlistPosition?: number
}
