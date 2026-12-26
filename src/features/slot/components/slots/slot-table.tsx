import { format } from "date-fns"
import { LucideCheckCircle } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"
import { Placeholder } from "@/components/placeholder"
import { Table, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { UtilizationMeter } from "@/components/utilization-meter"
import { getCourseSlots } from "@/features/slot/queries/get-course-slots"
import { ParsedSearchParams } from "@/features/slot/search-params"
import { getLocaleObjByLocaleStr } from "@/lib/date-fns"
import { SlotBookButton } from "../slot-book-button"
import { SlotLengthInMinutes } from "../slot-length-in-minutes"
import { SlotPagination } from "../slot-pagination"

type SlotTableProps = {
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

const SlotTable = async ({
  byOrganization = true,
  searchParams,
  showActiveSlots = true,
  showSlotsFromPast = false,
}: SlotTableProps) => {
  const t = await getTranslations("SlotTable")
  const localeStr = await getLocale()
  const locale = getLocaleObjByLocaleStr(localeStr)
  const { list: slots, metadata: slotMetadata } = await getCourseSlots(byOrganization, searchParams, {
    showActiveSlots,
    showSlotsFromPast,
  })

  return (
    <div className="flex-1 flex flex-col items-center gap-y-4 animate-fade-from-top">
      <div className="w-full max-w-105 flex-1 flex flex-col gap-y-0">
        <Table className="border">
          <TableHeader>
            <TableRow className="bg-primary ">
              <TableHead className="text-primary-foreground">
                <LucideCheckCircle />
              </TableHead>
              <TableHead className="text-primary-foreground">{t("occur-date")}</TableHead>
              <TableHead className="text-primary-foreground">{t("length-in-minutes")}</TableHead>
              <TableHead className="text-primary-foreground">{t("utilization")}</TableHead>
            </TableRow>
          </TableHeader>
          {slots.length ? (
            slots.map(async (slot) => {
              const slotBookButton = <SlotBookButton key={slot.id} id={slot.id} />
              const buttons = <>{slotBookButton}</>
              return (
                <TableRow key={slot.id}>
                  <TableCell className="flex justify-start gap-x-0">{buttons}</TableCell>
                  <TableCell>
                    <div>{slot.course.title}</div>
                    <div>{format(slot.occurDate ? slot.occurDate : "", "yyyy-MM-dd, HH:mm", { locale })}</div>
                  </TableCell>
                  <TableCell>
                    <SlotLengthInMinutes lengthInMinutes={slot.lengthInMinutes ? slot.lengthInMinutes : 0} />
                  </TableCell>
                  <TableCell>
                    <UtilizationMeter
                      totalBooked={slot.totalBooked}
                      totalCapacity={slot.totalCapacity}
                      reservations={slot.reservations}
                    />
                  </TableCell>
                </TableRow>
              )
            })
          ) : (
            <Placeholder label={t("no-slots-found")} />
          )}
        </Table>
      </div>

      <div className="w-full max-w-105">
        <SlotPagination paginatedSlotMetadata={slotMetadata} />
      </div>
    </div>
  )
}

export { SlotTable }
