"use client"

import { useTranslations } from "next-intl"
import { useActionState } from "react"
import { FieldError } from "@/components/form/field-error"
import { Form } from "@/components/form/form"
import { SubmitButton } from "@/components/form/submit-button"
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state"
import { Input } from "@/components/ui/input"
import { passwordForgot } from "../actions/password-forgot"

type PasswordForgotFormProps = {
  slotId?: string
}

const PasswordForgotForm = ({ slotId = "" }: PasswordForgotFormProps) => {
  const t = useTranslations("PasswordForgotForm")
  const [actionState, action] = useActionState(passwordForgot, EMPTY_ACTION_STATE)
  return (
    <Form action={action} actionState={actionState}>
      <Input
        name="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        placeholder={t("placeholder-email")}
        defaultValue={actionState.payload?.get("email") as string}
      />
      <FieldError actionState={actionState} name="email" />

      <input type="hidden" name="slotId" value={slotId} />

      <SubmitButton label={t("send-email")} />
    </Form>
  )
}

export { PasswordForgotForm }
