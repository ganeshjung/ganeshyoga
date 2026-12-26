import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { CardCompact } from "@/components/card-compact"
import { toActionState } from "@/components/form/utils/to-action-state"
import { Placeholder } from "@/components/placeholder"
import { Separator } from "@/components/ui/separator"
import { BookingItem } from "@/features/booking/components/booking-item"
import { getBookingsOfSlot } from "@/features/booking/queries/get-bookings-of-slot"
import { getInstructors, InstructorDTO } from "@/features/instructor/queries/get-instructors"
import { getLocations, LocationDTO } from "@/features/location/queries/get-locations"
import { getActiveOrganization } from "@/features/organization/queries/get-active-organization"
import { SlotUpdateForm } from "@/features/slot/components/slot-update-form"
import { getSlot } from "@/features/slot/queries/get-slot"
import { updateSchedulePath } from "@/paths"

type SlotUpdatePageProps = {
  params: Promise<{
    slotId: string
  }>
}

const SlotUpdatePage = async ({ params }: SlotUpdatePageProps) => {
  const t = await getTranslations("SlotUpdatePage")
  const { slotId } = await params

  const slot = await getSlot(slotId)

  const isSlotFound = !!slot

  if (!isSlotFound) {
    notFound()
  }

  const activeOrganization = await getActiveOrganization()
  if (!activeOrganization) {
    toActionState("ERROR", t("ERROR-organization-not-found"))
    return <></>
  }
  const instructors: InstructorDTO[] = await getInstructors(activeOrganization.id)
  const locations: LocationDTO[] = await getLocations(activeOrganization.id)

  const { actualBookings, waitlistedBookings } = await getBookingsOfSlot(slotId, null)

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Breadcrumbs
        breadcrumbs={[
          { title: t("breadcrump-update-schedule"), href: updateSchedulePath() },
          { title: t("breadcrump-slot-update") },
        ]}
      />

      <Separator />
      <div className="flex-1 flex flex-col justify-center items-center">
        <CardCompact
          title={t("title")}
          description={t("description")}
          className="w-full max-w-105 animate-fade-from-top"
          content={<SlotUpdateForm instructors={instructors} locations={locations} slot={slot} />}
        />
        <div className="w-full max-w-105">
          {!actualBookings || actualBookings.length === 0 ? (
            <div className="mt-4">
              <Placeholder label={t("no-bookings-found")} />
            </div>
          ) : (
            actualBookings.map((booking) => {
              return booking.status === "BOOKED" ? (
                <div className="mt-4" key={booking.id}>
                  {<BookingItem booking={booking} plannerCancelFlag={true} />}
                </div>
              ) : null
            })
          )}
          {/* the waitlist, in the order in which places are given */}
          {waitlistedBookings.map((booking, index) => (
            <div className="mt-4" key={booking.id}>
              <BookingItem booking={{ ...booking, waitlistPosition: index + 1 }} plannerCancelFlag={true} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default SlotUpdatePage
