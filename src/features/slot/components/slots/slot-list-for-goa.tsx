import { getTranslations } from "next-intl/server"
import { Placeholder } from "@/components/placeholder"
import { getCourseSlots } from "@/features/slot/queries/get-course-slots"
import { ParsedSearchParams } from "@/features/slot/search-params"
import { SlotPagination } from "../slot-pagination"
import { SlotItem } from "./slot-item"

type SlotListForGoaProps = {
  byOrganization?: boolean
  searchParams: ParsedSearchParams
  showActiveSlots?: boolean
  showSlotsFromPast?: boolean
  courseTitleFlag?: boolean
  userBookingInfoFlag?: boolean
  planerBookingInfoFlag?: boolean
  cardAsLinkFlag?: boolean
  slotUpdateButtonsFlag?: boolean
  goaFlag?: boolean
}

const SlotListForGoa = async ({
  byOrganization = true,
  searchParams,
  showActiveSlots = true,
  showSlotsFromPast = false,
}: SlotListForGoaProps) => {
  const t = await getTranslations("SlotListForGoa")
  const { list: slots, metadata: slotMetadata } = await getCourseSlots(byOrganization, searchParams, {
    showActiveSlots,
    showSlotsFromPast,
  })

  return (
    <div className="flex-1 flex flex-col items-center gap-y-4 animate-fade-from-top">
      <div className="w-full max-w-105 flex-1 flex flex-col gap-y-2">
        {slots.length ? (
          slots.map(async (slot) => {
            return (
              <SlotItem
                key={slot.id}
                slot={slot}
                courseTitleFlag={true}
                instructorFlag={false}
                locationFlag={false}
                hintFlag={false}
                userBookingInfoFlag={true}
                cardAsLinkFlag={true}
                goaFlag={true}
              />
            )
          })
        ) : (
          <Placeholder label="No slots found" />
        )}
      </div>

      <div className="w-full max-w-105">
        <SlotPagination paginatedSlotMetadata={slotMetadata} />
      </div>
    </div>
  )
}

export { SlotListForGoa }
