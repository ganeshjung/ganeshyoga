import { getTranslations } from "next-intl/server"
import { Placeholder } from "@/components/placeholder"
import { getBookings } from "../queries/get-bookings"
import { ParsedSearchParams } from "../search-params"
import { BookingCancelledFilter } from "./booking-cancelled-filter"
import { BookingDateFilter } from "./booking-date-filter"
import { BookingItem } from "./booking-item"
import { BookingPagination } from "./booking-pagination"
import { MyBookingItem } from "./my-booking-item"

type BookingListProps = {
  userId?: string
  slotId?: string
  byOrganization?: boolean
  searchParams: ParsedSearchParams
}

const BookingList = async ({ userId, byOrganization = true, searchParams }: BookingListProps) => {
  const t = await getTranslations("BookingList")

  const {
    list: bookings,
    metadata: bookingMetadata,
    cancelledCount,
  } = await getBookings(userId, byOrganization, searchParams)

  return (
    <div className="flex flex-col items-center gap-y-4">
      <div className="w-full max-w-105 flex flex-col gap-y-4">
        <BookingDateFilter />
        {/* only if there are cancelled bookings; stays visible while on, so it can be switched off */}
        {cancelledCount > 0 || searchParams.showCancelled ? <BookingCancelledFilter /> : null}
        {bookings.length ? (
          bookings.map(async (booking) => {
            return (
              <div key={booking.id}>
                {userId ? <MyBookingItem booking={booking} /> : <BookingItem booking={booking} />}
              </div>
            )
          })
        ) : (
          <Placeholder label={t("no-bookings-found")} />
        )}
      </div>

      <div className="w-full max-w-105">
        <BookingPagination paginatedBookingMetadata={bookingMetadata} />
      </div>
    </div>
  )
}

export { BookingList }
