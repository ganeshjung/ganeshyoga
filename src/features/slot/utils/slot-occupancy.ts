// Occupied places of a slot: real bookings plus reservations made outside the booking system.
// Plain functions, usable on the server and in client components.

type SlotOccupancy = {
  totalBooked: number | null
  reservations: number
  totalCapacity: number | null
}

export const occupiedPlaces = (slot: Pick<SlotOccupancy, "totalBooked" | "reservations">) =>
  (slot.totalBooked ?? 0) + slot.reservations

// without a capacity a slot is never full
export const isSlotFull = (slot: SlotOccupancy) => !!slot.totalCapacity && occupiedPlaces(slot) >= slot.totalCapacity

export const freePlaces = (slot: SlotOccupancy) =>
  slot.totalCapacity ? Math.max(0, slot.totalCapacity - occupiedPlaces(slot)) : 0
