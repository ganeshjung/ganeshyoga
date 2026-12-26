"use client"

import { useTranslations } from "next-intl"
import { useActionState } from "react"
import { FieldError } from "@/components/form/field-error"
import { Form } from "@/components/form/form"
import { SubmitButton } from "@/components/form/submit-button"
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { SlotWithMetadata } from "@/features/slot/types"
import { isSlotFull } from "@/features/slot/utils/slot-occupancy"
import { createBooking } from "../actions/create-booking"

type BookingCreateFormProps = {
  className?: string
  slot: SlotWithMetadata
}
const BookingCreateForm = ({ className, slot }: BookingCreateFormProps) => {
  const t = useTranslations("BookingCreateForm")

  const [actionState, action] = useActionState(createBooking.bind(null, slot.id), EMPTY_ACTION_STATE)
  // a full slot can be booked on the waitlist (the server decides again when booking)
  const full = isSlotFull(slot)

  return (
    <Form action={action} actionState={actionState}>
      {/*onSuccess={handleClose} */}
      {full ? (
        <div className="rounded-md border border-amber-600 p-2 md:text-sm">
          <div className="font-semibold">{t("slot-full")}</div>
          <div className="text-muted-foreground">{t("waitlist-text")}</div>
        </div>
      ) : null}
      <div className="gap-2 space-y-2">
        <FieldGroup>
          <FieldLabel>
            <Field className={className ? className : "bg-transparent"} orientation="horizontal">
              <Checkbox name="legalNoticeAccepted" id="legalNoticeAccepted" />
              <FieldContent className="col-span-4">
                <FieldTitle>{t("legal-notice-accepted") + "*"}</FieldTitle>
                <FieldDescription>{t("legal-notice-text")}</FieldDescription>
              </FieldContent>
            </Field>
          </FieldLabel>
        </FieldGroup>

        <div className="gap-2">
          <FieldError actionState={actionState} name="legalNoticeAccepted" />
        </div>
      </div>

      <SubmitButton label={full ? t("book-waitlist") : t("book")} />
    </Form>
  )
}

export { BookingCreateForm }
