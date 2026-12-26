"use client"

import clsx from "clsx"
import { format } from "date-fns"
import { useLocale, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SlotItem } from "@/features/slot/components/slots/slot-item"
import { Link } from "@/i18n/navigation"
import { getLocaleObjByLocaleStr } from "@/lib/date-fns"
import { mybookingCancelPath } from "@/paths"
import { BookingWithMetadata } from "../types"
import { BOOKING_ICONS } from "./constants"

type MyBookingItemProps = {
  booking: BookingWithMetadata
  showSlotCardFlag?: boolean
}

const MyBookingItem = ({ booking, showSlotCardFlag = true }: MyBookingItemProps) => {
  const t = useTranslations("MyBookingItem")
  const localeStr = useLocale()
  const locale = getLocaleObjByLocaleStr(localeStr)

  const cancelButtonLarge = (
    <Button className="mt-2" variant="default" asChild>
      <Link prefetch href={mybookingCancelPath(booking.id)}>
        {t("cancel")}
      </Link>
    </Button>
  )

  const isWide = true

  return (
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
          </CardHeader>
          <CardContent>
            {showSlotCardFlag ? (
              booking.slot ? (
                <div className="mb-4">
                  <SlotItem className="bg-background01" slot={booking.slot}></SlotItem>
                </div>
              ) : null
            ) : (
              <div>
                {format(booking.slot?.occurDate ? booking.slot?.occurDate : "", "Pp", { locale }) +
                  `,  ${booking.slot?.lengthInMinutes} min`}
              </div>
            )}
            <div className="text-muted-foreground">
              <span className="font-semibold">{t("booked-by")} </span>
              {booking.user?.username}
            </div>
            <div className="text-muted-foreground mb-2">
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
            {booking.status === "BOOKED" || booking.status === "WAITLISTED" ? cancelButtonLarge : null}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export { MyBookingItem }
