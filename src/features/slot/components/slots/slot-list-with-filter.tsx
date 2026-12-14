import { getTranslations } from "next-intl/server"
import { Placeholder } from "@/components/placeholder"
import { getAuth } from "@/features/auth/actions/get-auth"
import { isSingleOrganizationMode } from "@/features/configuration/queries/is-single-organization-mode"
import { getAllCoursesWithActiveSlots } from "@/features/course/queries/get-all-courses-with-active-slots"
import { getAllOrganizations } from "@/features/organization/queries/get-all-organizations"
import { getCourseSlots } from "@/features/slot/queries/get-course-slots"
import { ParsedSearchParams } from "@/features/slot/search-params"
import { SlotCourseFilterSelect } from "../slot-course-filter-select"
import { SlotEventFilterCheckbox } from "../slot-event-filter-checkbox"
import { SlotOrganizationFilterSelect } from "../slot-organization-filter-select"
import { SlotPagination } from "../slot-pagination"
import { SlotItem } from "./slot-item"

type SlotListWithFilterProps = {
  byOrganization?: boolean
  searchParams: ParsedSearchParams
  showActiveSlots?: boolean
  showSlotsFromPast?: boolean
  courseTitleFlag?: boolean
  userBookingInfoFlag?: boolean
  planerBookingInfoFlag?: boolean
  cardAsLinkFlag?: boolean
  slotUpdateButtonsFlag?: boolean
  eventFilterFlag?: boolean
}

const SlotListWithFilter = async ({
  byOrganization = true,
  searchParams,
  showActiveSlots = true,
  showSlotsFromPast = false,
  courseTitleFlag = false,
  userBookingInfoFlag = false,
  planerBookingInfoFlag = false,
  cardAsLinkFlag = false,
  slotUpdateButtonsFlag = false,
  eventFilterFlag = true,
}: SlotListWithFilterProps) => {
  const { user } = await getAuth()
  const t = await getTranslations("SlotListWithFilter")
  const { list: slots, metadata: slotMetadata } = await getCourseSlots(byOrganization, searchParams, {
    showActiveSlots,
    showSlotsFromPast,
  })

  const organizations = await getAllOrganizations()

  let organizationFilterOptions = [{ label: t("all-organizations"), filterKey: "organizationId", filterValue: "" }]
  const organizationFilterOptions2 = organizations.map((organization) => {
    return { label: organization.name, filterKey: "organizationId", filterValue: organization.id }
  })
  organizationFilterOptions = organizationFilterOptions.concat(organizationFilterOptions2)

  const courses = await getAllCoursesWithActiveSlots(true)

  // const coursesWithActiveSlots = courses.filter((course) => {
  //   return hasCourseActiveSlots(course.id)
  // console.log(
  //   `in SlotListWithFilter: slots.length=${slots.length}, slots.length > 0 =${slots.length > 0 ? true : false}`,
  // )
  // return slots.length > 0 ? true : false
  // })

  console.log(`in SlotListWithFilter(2): coursesWithActiveSlots.length=${courses.length}`)

  let courseFilterOptions = [{ label: t("all-courses"), filterKey: "courseId", filterValue: "" }]
  const courseFilterOptions2 = courses.map((course) => {
    return { label: course.title, filterKey: "courseId", filterValue: course.id }
  })
  courseFilterOptions = courseFilterOptions.concat(courseFilterOptions2)

  return (
    <div className="flex-1 flex flex-col items-center gap-y-4 animate-fade-from-top">
      {isSingleOrganizationMode() ? null : user ? null : (
        <div className="w-full max-w-105 flex gap-x-2">
          <SlotOrganizationFilterSelect options={organizationFilterOptions} />
        </div>
      )}
      <div className="w-full max-w-105 flex gap-x-2">
        <SlotCourseFilterSelect options={courseFilterOptions} />
      </div>
      {eventFilterFlag ? (
        <div className="w-full max-w-105 flex gap-x-2">
          <SlotEventFilterCheckbox />
        </div>
      ) : null}

      <div className="w-full max-w-105 flex-1 flex flex-col gap-y-4">
        {slots.length ? (
          slots.map(async (slot) => {
            return (
              <div key={slot.id} className="w-full max-w-105 flex flex-col gap-y-2">
                <SlotItem
                  slot={slot}
                  courseTitleFlag={courseTitleFlag}
                  userBookingInfoFlag={userBookingInfoFlag}
                  planerBookingInfoFlag={planerBookingInfoFlag}
                  cardAsLinkFlag={cardAsLinkFlag}
                  slotUpdateButtonsFlag={slotUpdateButtonsFlag}
                />
              </div>
            )
          })
        ) : (
          <Placeholder label={t("no-slots-found")} />
        )}
      </div>

      <div className="w-full max-w-105">
        <SlotPagination paginatedSlotMetadata={slotMetadata} />
      </div>
    </div>
  )
}

export { SlotListWithFilter }
