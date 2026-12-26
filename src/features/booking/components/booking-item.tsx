"use client"

import clsx from "clsx"
import { format } from "date-fns"
import { useLocale, useTranslations } from "next-intl"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SlotItem } from "@/features/slot/components/slots/slot-item"
import { getLocaleObjByLocaleStr } from "@/lib/date-fns"
import { BookingWithMetadata } from "../types"
import { BookingCancelByPlannerButton } from "./booking-cancel-by-planner-button"
import { BOOKING_ICONS } from "./constants"

type BookingItemProps = {
  booking: BookingWithMetadata
  showSlotCardFlag?: boolean
  // planner view: button to cancel for a participant who cancelled in person
  plannerCancelFlag?: boolean
}

const BookingItem = ({ booking, showSlotCardFlag = false, plannerCancelFlag = false }: BookingItemProps) => {
  const t = useTranslations("BookingItem")
  const localeStr = useLocale()
  const locale = getLocaleObjByLocaleStr(localeStr)

  const isWide = true

  const card = (
    <div
      className={clsx("w-full flex flex-col gap-y-4", {
        "max-w-145": isWide,
        "max-w-105": !isWide,
      })}
    >
      <div className="flex gap-x-2">
        <Card className="w-full md:text-sm">
          <CardHeader>
            <CardTitle className="flex gap-x-2">
              <span>{BOOKING_ICONS[booking.status]}</span>
              <span>{booking.slot?.course.title}</span>
            </CardTitle>
            <div>
              {format(booking.slot?.occurDate ? booking.slot?.occurDate : "", "Pp", { locale }) +
                `,  ${booking.slot?.lengthInMinutes} min`}
            </div>
          </CardHeader>
          <CardContent>
            {showSlotCardFlag ? (
              booking.slot ? (
                <div className="mb-2">
                  <SlotItem slot={booking.slot}></SlotItem>
                </div>
              ) : null
            ) : null}
            <div className="text-muted-foreground">
              <span className="font-semibold">{t("booked-by")} </span>
              {booking.user?.username}
            </div>
            <div className="text-muted-foreground">
              <span className="font-semibold">{t("booked-on")} </span>
              {format(booking.createdAt, "Pp", { locale })}
            </div>
            {booking.status === "WAITLISTED" ? (
              <div className="text-amber-700 font-semibold">
                {booking.waitlistPosition
                  ? t("waitlisted-position", { position: booking.waitlistPosition })
                  : t("waitlisted")}
              </div>
            ) : null}
            {booking.promotedAt ? (
              <div className="text-muted-foreground">
                <span className="font-semibold">{t("promoted-on")} </span>
                {format(booking.promotedAt, "Pp", { locale })}
              </div>
            ) : null}
            {booking.cancelledAt ? (
              <div className="text-muted-foreground">
                <span className="font-semibold">{t("cancelled-on")} </span>
                {format(booking.cancelledAt, "Pp", { locale })}
              </div>
            ) : null}
            {booking.cancelReason ? (
              <div className="text-muted-foreground">
                <span className="font-semibold">{`${t("cancel-reason")}: `} </span>
                {booking.cancelReason}
              </div>
            ) : null}
            {plannerCancelFlag && (booking.status === "BOOKED" || booking.status === "WAITLISTED") ? (
              <BookingCancelByPlannerButton bookingId={booking.id} username={booking.user?.username} />
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
    // <Card className="text-sm p-4 flex-1 flex-col gap-y-1">
    //   <div className="flex space-x-1">
    //     <span className="font-semibold">{booking.slot?.course.title}</span>
    //   </div>
    //   <div className="font-semibold">
    //     {/* <span>{t("occur-date")} </span> */}
    //     {format(booking.slot?.occurDate ? booking.slot?.occurDate : "", "Pp", { locale }) +
    //       `,  ${booking.slot?.lengthInMinutes} min`}
    //   </div>
    //   <Separator />
    //   <div className="text-muted-foreground">
    //     <span className="font-semibold">{t("booked-by")} </span>
    //     {booking.user?.username}
    //   </div>
    //   <div className="text-muted-foreground">
    //     <span className="font-semibold">{t("booked-on")} </span>
    //     {format(booking.createdAt, "Pp", { locale })}
    //   </div>
    //   {booking.slot?.content ? (
    //     <div className="text-muted-foreground">
    //       <span className="font-semibold">{t("hint")}</span> {booking.slot?.content}
    //     </div>
    //   ) : null}
    // </Card>
  )

  // const isWide = true

  return (
    <div
      className={clsx("w-full flex flex-col gap-y-2 justify-center", {
        "max-w-145": isWide,
        "max-w-105": !isWide,
      })}
    >
      <div className="flex flex-w gap-x-2">{card}</div>
    </div>
  )
}

export { BookingItem }
