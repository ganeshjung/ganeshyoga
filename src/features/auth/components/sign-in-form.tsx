"use client"

import { useTranslations } from "next-intl"
import { useActionState } from "react"
import { ParsedSearchParams } from "@/app/[locale]/(gaa)/book-slot/_nuqs/search-params"
import { FieldError } from "@/components/form/field-error"
import { Form } from "@/components/form/form"
import { SubmitButton } from "@/components/form/submit-button"
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { signIn } from "../actions/sign-in"

type SignInFormProps = {
  searchParams: ParsedSearchParams
}
const SignInForm = ({ searchParams }: SignInFormProps) => {
  const t = useTranslations("SignInForm")
  const [actionState, action] = useActionState(signIn, EMPTY_ACTION_STATE)
  return (
    <Form action={action} actionState={actionState}>
      <Input
        name="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        placeholder={t("email-placeholder")}
        defaultValue={actionState.payload?.get("email") as string}
      />
      <FieldError actionState={actionState} name="email" />
      <Input
        name="password"
        autoComplete="current-password"
        placeholder={t("password-placeholder")}
        defaultValue={actionState.payload?.get("password") as string}
        type="password"
      />
      <FieldError actionState={actionState} name="password" />
      <div className="flex items-center gap-x-2 my-1">
        <Checkbox
          id="rememberMe"
          name="rememberMe"
          value="on"
          defaultChecked={actionState.payload?.get("rememberMe") === "on"}
        />
        <Label htmlFor="rememberMe">{t("remember-me")}</Label>
      </div>

      <input type="hidden" name="slotId" value={searchParams.slotId} />
      <SubmitButton label={t("log-in")} />
    </Form>
  )
}

export { SignInForm }
