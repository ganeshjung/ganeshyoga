"use client"

import { CheckedState } from "@radix-ui/react-checkbox"
import { useTranslations } from "next-intl"
import { useQueryState } from "nuqs"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { paginationOptions, paginationParser, showCancelledParser } from "../search-params"

const BookingCancelledFilter = () => {
  const t = useTranslations("BookingCancelledFilter")
  const [showCancelled, setShowCancelled] = useQueryState("showCancelled", showCancelledParser)
  const [, setPage] = useQueryState("page", paginationParser.page.withOptions(paginationOptions))

  const handleChecked = (checked: CheckedState) => {
    setShowCancelled(checked === true)
    setPage(0)
  }

  return (
    <div className="flex items-center gap-x-2">
      <Checkbox id="showCancelled" checked={showCancelled} onCheckedChange={handleChecked} />
      <Label htmlFor="showCancelled">{t("show-cancelled")}</Label>
    </div>
  )
}

export { BookingCancelledFilter }
