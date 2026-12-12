"use client"

import { useTranslations } from "next-intl"
import { useActionState } from "react"
import { Form } from "@/components/form/form"
import { SubmitButton } from "@/components/form/submit-button"
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state"
import { emailVerificationResend } from "../actions/email-verification-resend"

type EmailVerificationResendFormProps = {
  slotId?: string
}

const EmailVerificationResendForm = ({ slotId = "" }: EmailVerificationResendFormProps) => {
  const t = useTranslations("EmailVerificationResendForm")
  const [actionState, action] = useActionState(emailVerificationResend, EMPTY_ACTION_STATE)
  return (
    <Form action={action} actionState={actionState}>
      <input type="hidden" name="slotId" value={slotId} />
      <SubmitButton label={t("resend-code")} variant="ghost" />
    </Form>
  )
}

export { EmailVerificationResendForm }
