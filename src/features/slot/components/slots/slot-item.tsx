"use client"

import { format } from "date-fns"
import { useLocale, useTranslations } from "next-intl"
import { Card } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { UtilizationMeter } from "@/components/utilization-meter"
import { Link } from "@/i18n/navigation"
import { getLocaleObjByLocaleStr } from "@/lib/date-fns"
import { cn } from "@/lib/utils"
import { slotBookPath } from "@/paths"
import { getBaseUrl } from "@/utils/url"
import { SlotWithMetadata } from "../../types"
import { occupiedPlaces } from "../../utils/slot-occupancy"
import { SlotDeleteAndCancelButton } from "../slot-delete-and-cancel-button"
import { SlotDeleteButton } from "../slot-delete-button"
import { SlotEditButton } from "../slot-edit-button"
import { SlotUpdateButton } from "../slot-update-button"

type SlotItemProps = {
  className?: string
  slot: SlotWithMetadata
  courseTitleFlag?: boolean
  instructorFlag?: boolean
  locationFlag?: boolean
  hintFlag?: boolean
  userBookingInfoFlag?: boolean
  planerBookingInfoFlag?: boolean
  cardAsLinkFlag?: boolean
  slotUpdateButtonsFlag?: boolean
  slotFinishOffButtonsFlag?: boolean
  goaFlag?: boolean
}

const SlotItem = ({
  className,
  slot,
  courseTitleFlag = false,
  instructorFlag = true,
  locationFlag = true,
  hintFlag = true,
  userBookingInfoFlag = false,
  planerBookingInfoFlag = false,
  cardAsLinkFlag = false,
  slotUpdateButtonsFlag = false,
  slotFinishOffButtonsFlag = false,
  goaFlag = false,
}: SlotItemProps) => {
  const localeStr = useLocale()
  const locale = getLocaleObjByLocaleStr(localeStr)
  const t = useTranslations("SlotItem")

  const card = (
    <Card className={cn("md:text-sm p-4 flex-1 flex flex-col gap-y-1", className)}>
      {courseTitleFlag ? (
        <div className="flex space-x-1">
          <span className="font-semibold">{slot.course.title}</span>
        </div>
      ) : null}
      <div className="flex justify-between font-semibold">
        {format(slot.occurDate ? slot.occurDate : "", "EEEE', 'PPp", { locale })}
      </div>
      <Separator />
      {!slot.lengthInMinutes || slot.lengthInMinutes >= 300 || slot.lengthInMinutes == 0 ? (
        <div className="text-muted-foreground">
          <span className="font-semibold">{t("end-date")}</span>{" "}
          {format(slot.endDate ? slot.endDate : "", "PP', 'p", { locale })}
        </div>
      ) : (
        <div className="text-muted-foreground">
          <span className="font-semibold">{t("length-in-minutes")}</span> {slot.lengthInMinutes}
        </div>
      )}
      {instructorFlag && slot.instructor ? (
        <div className="text-muted-foreground">
          <span className="font-semibold">{t("instructor")}</span> {slot.instructor.nickName}
        </div>
      ) : null}
      {locationFlag && slot.location ? (
        <div className="text-muted-foreground">
          <span className="font-semibold">{t("location")}</span> {slot.location.shortName}
        </div>
      ) : null}
      {hintFlag && slot.content ? (
        <div className="text-muted-foreground">
          <span className="font-semibold">{t("hint")}</span> {slot.content}
        </div>
      ) : null}
      {/* the line "Auslastung" only once a place is occupied (booking or reservation) and a capacity is set */}
      {userBookingInfoFlag && occupiedPlaces(slot) > 0 && slot.totalCapacity ? (
        <div className="text-muted-foreground">
          <Separator />
          <div className="mt-2 flex">
            <span className="font-semibold">{`${t("utilization")}`}</span>&nbsp;
            <UtilizationMeter
              totalBooked={slot.totalBooked}
              totalCapacity={slot.totalCapacity}
              reservations={slot.reservations}
            />
          </div>
        </div>
      ) : null}
      {planerBookingInfoFlag ? (
        <div className="text-muted-foreground">
          <Separator />
          <div className="flex mt-2">
            <span className="font-semibold">{`${t("utilization")}`}</span>&nbsp;
            <UtilizationMeter
              totalBooked={slot.totalBooked}
              totalCapacity={slot.totalCapacity}
              reservations={slot.reservations}
              totalWaitlisted={slot.totalWaitlisted}
              planerInfoFlag={true}
            />
          </div>
        </div>
      ) : null}
    </Card>
  )

  const goaPath = `${getBaseUrl()}${slotBookPath(slot.id)}`
  const cardAsLink = goaFlag ? (
    <Link className="text-sm flex-1 flex flex-col" href={goaPath} target="_blank">
      {card}
    </Link>
  ) : (
    <Link className="text-sm flex-1 flex flex-col" prefetch href={slotBookPath(slot.id)}>
      {card}
    </Link>
  )
  const slotEditButton = <SlotEditButton key={slot.id} id={slot.id} courseId={slot.courseId} />
  const slotDeleteButton = <SlotDeleteButton id={slot.id} key="1" />

  const slotUpdateButton = <SlotUpdateButton key={slot.id} id={slot.id} />
  const slotDeleteAndCancelButton = <SlotDeleteAndCancelButton key="2" id={slot.id} />

  const slotFinishOffButtons = [slotEditButton, slotDeleteButton]
  const slotUpdateButtons = [slotUpdateButton, slotDeleteAndCancelButton]

  return (
    <div className="flex gap-x-2">
      {cardAsLinkFlag ? cardAsLink : card}
      {slotFinishOffButtonsFlag ? <div className="flex flex-col gap-y-1">{slotFinishOffButtons}</div> : null}
      {slotUpdateButtonsFlag ? <div className="flex flex-col gap-y-1">{slotUpdateButtons}</div> : null}
    </div>
  )
}

export { SlotItem }
