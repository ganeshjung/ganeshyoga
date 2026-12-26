"use client"

import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useActionState, useState } from "react"
import { FieldError } from "@/components/form/field-error"
import { Form } from "@/components/form/form"
import { SubmitButton } from "@/components/form/submit-button"
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cancelBookingByPlanner } from "../actions/cancel-booking-by-planner"

type BookingCancelByPlannerButtonProps = {
  bookingId: string
  username?: string
}

// for planners: cancel a booking or waitlist entry for a participant who cancelled in person
const BookingCancelByPlannerButton = ({ bookingId, username }: BookingCancelByPlannerButtonProps) => {
  const t = useTranslations("BookingCancelByPlannerButton")
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const [actionState, action] = useActionState(cancelBookingByPlanner.bind(null, bookingId), EMPTY_ACTION_STATE)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="mt-2" variant="outline" size="sm">
          {t("cancel")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description", { username: username ?? "" })}</DialogDescription>
        </DialogHeader>
        <Form action={action} actionState={actionState} onSuccess={() => {
            setOpen(false)
            // show the booking as cancelled and a promoted participant as booked
            router.refresh()
          }}>
          <Label htmlFor={`cancelReason-${bookingId}`}>{t("cancel-reason")}</Label>
          <Textarea
            id={`cancelReason-${bookingId}`}
            name="cancelReason"
            placeholder={t("cancel-reason-placeholder")}
            defaultValue={(actionState.payload?.get("cancelReason") as string) ?? ""}
          />
          <FieldError actionState={actionState} name="cancelReason" />
          <SubmitButton label={t("confirm")} />
        </Form>
      </DialogContent>
    </Dialog>
  )
}

export { BookingCancelByPlannerButton }
