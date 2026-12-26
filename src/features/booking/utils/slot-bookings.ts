import { Prisma, PrismaClient } from "@prisma/client"
import { freePlaces, isSlotFull } from "@/features/slot/utils/slot-occupancy"

// Booking, cancelling and slot updates with waitlist. Every function runs one transaction with
// the slot row locked, so concurrent requests for the same slot run one after the other: a
// place cannot be given twice and a slot cannot be overbooked.
// The database client is a parameter so that tests can run the same code on a test database.

// Locks the slot row until the end of the transaction.
export const lockSlot = async (tx: Prisma.TransactionClient, slotId: string) => {
  await tx.$queryRaw`SELECT id FROM "Slot" WHERE id = ${slotId} FOR UPDATE`
}

export type PromotedBooking = {
  bookingId: string
  username: string
  email: string
}

// Recounts BOOKED and WAITLISTED bookings of the slot and gives free places to the waitlist,
// first come first served (createdAt), as long as the slot is active and has not started.
// Call it inside a transaction after lockSlot. Returns the promoted bookings, to be emailed
// after the transaction has committed.
export const recountSlotAndPromote = async (tx: Prisma.TransactionClient, slotId: string) => {
  const slot = await tx.slot.findUniqueOrThrow({ where: { id: slotId } })
  let totalBooked = await tx.booking.count({ where: { slotId, status: "BOOKED" } })
  let promoted: PromotedBooking[] = []

  const now = new Date()
  const free = freePlaces({ ...slot, totalBooked })
  if (free > 0 && slot.status === "ACTIVE" && slot.occurDate && slot.occurDate > now) {
    const waiting = await tx.booking.findMany({
      where: { slotId, status: "WAITLISTED" },
      orderBy: { createdAt: "asc" },
      take: free,
      include: { user: { select: { username: true, email: true } } },
    })
    if (waiting.length > 0) {
      await tx.booking.updateMany({
        where: { id: { in: waiting.map((booking) => booking.id) } },
        data: { status: "BOOKED", promotedAt: now },
      })
      totalBooked += waiting.length
      promoted = waiting.flatMap((booking) =>
        booking.user ? [{ bookingId: booking.id, username: booking.user.username, email: booking.user.email }] : [],
      )
    }
  }

  const totalWaitlisted = await tx.booking.count({ where: { slotId, status: "WAITLISTED" } })
  await tx.slot.update({ where: { id: slotId }, data: { totalBooked, totalWaitlisted } })

  return { promoted }
}

type BookSlotArgs = {
  slotId: string
  userId: string
  organizationId: string
  legalNoticeAccepted: boolean
}

// Books a place, or a place on the waitlist when the slot is full.
export const bookSlot = async (
  db: PrismaClient,
  { slotId, userId, organizationId, legalNoticeAccepted }: BookSlotArgs,
) =>
  await db.$transaction(async (tx) => {
    await lockSlot(tx, slotId)

    // already booked or on the waitlist?
    const duplicate = await tx.booking.findFirst({
      where: { slotId, userId, status: { in: ["BOOKED", "WAITLISTED"] } },
    })
    if (duplicate) {
      return { ok: false as const, alreadyStatus: duplicate.status }
    }

    // free places go to the waitlist first, then the new booking sees whether the slot is full
    const { promoted } = await recountSlotAndPromote(tx, slotId)
    const slot = await tx.slot.findUniqueOrThrow({ where: { id: slotId } })
    const full = isSlotFull(slot)

    const booking = await tx.booking.create({
      data: {
        organizationId,
        slotId,
        userId,
        legalNoticeAccepted,
        // a full slot can still be booked, on the waitlist
        status: full ? "WAITLISTED" : "BOOKED",
      },
    })
    await recountSlotAndPromote(tx, slotId)

    const waitlistPosition = full ? await tx.booking.count({ where: { slotId, status: "WAITLISTED" } }) : 0
    return { ok: true as const, booking, promoted, waitlistPosition }
  })

type CancelBookingArgs = {
  bookingId: string
  slotId: string
  cancelReason: string
}

// Cancels a booking or a waitlist entry. A place that became free goes to the next on the waitlist.
// Returns null if the booking was not BOOKED or WAITLISTED (e.g. cancelled twice).
export const cancelBooking = async (db: PrismaClient, { bookingId, slotId, cancelReason }: CancelBookingArgs) =>
  await db.$transaction(async (tx) => {
    await lockSlot(tx, slotId)
    const { count } = await tx.booking.updateMany({
      where: { id: bookingId, slotId, status: { in: ["BOOKED", "WAITLISTED"] } },
      data: { status: "CANCELLED", cancelReason, cancelledAt: new Date() },
    })
    if (count === 0) return null
    return await recountSlotAndPromote(tx, slotId)
  })

// Updates a slot. More capacity or fewer reservations give places to the waitlist.
export const updateSlotAndPromote = async (db: PrismaClient, slotId: string, data: Prisma.SlotUncheckedUpdateInput) =>
  await db.$transaction(async (tx) => {
    await lockSlot(tx, slotId)
    const slot = await tx.slot.update({ where: { id: slotId }, data })
    const { promoted } = await recountSlotAndPromote(tx, slotId)
    return { slot, promoted }
  })

// The studio cancels the slot: it is archived and its bookings and waitlist entries are
// cancelled; nobody gets a place.
export const cancelSlotByStudio = async (db: PrismaClient, slotId: string, cancelReason: string) =>
  await db.$transaction(async (tx) => {
    await lockSlot(tx, slotId)
    const now = new Date()
    await tx.slot.update({ where: { id: slotId }, data: { status: "ARCHIVED" } })
    await tx.booking.updateMany({
      where: { slotId, status: { in: ["BOOKED", "WAITLISTED"] }, slot: { occurDate: { gt: now } } },
      data: { status: "CANCELLED_BY_STUDIO", cancelReason, cancelledAt: now },
    })
    await recountSlotAndPromote(tx, slotId)
  })
