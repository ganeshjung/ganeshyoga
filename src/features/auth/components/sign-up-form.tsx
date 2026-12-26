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
import { signUp } from "../actions/sign-up"

type SignUpFormProps = {
  searchParams: ParsedSearchParams
}
const SignUpForm = ({ searchParams }: SignUpFormProps) => {
  const t = useTranslations("SignUpForm")
  const [actionState, action] = useActionState(signUp, EMPTY_ACTION_STATE)
  return (
    <Form action={action} actionState={actionState}>
      <Input
        name="username"
        autoComplete="name"
        placeholder={t("name-placeholder")}
        defaultValue={actionState.payload?.get("username") as string}
      />
      <FieldError actionState={actionState} name="username" />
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
        autoComplete="new-password"
        placeholder={t("password-placeholder")}
        defaultValue={actionState.payload?.get("password") as string}
        type="password"
      />
      <FieldError actionState={actionState} name="password" />
      <div className="flex items-start gap-x-2 my-1">
        <Checkbox
          id="newsletter"
          name="newsletter"
          value="on"
          className="mt-0.5"
          defaultChecked={actionState.payload?.get("newsletter") === "on"}
        />
        <Label htmlFor="newsletter" className="leading-snug">
          {t("newsletter")}
        </Label>
      </div>
      {/* <Input
        name="confirmPassword"
        placeholder="Confirm Password"
        defaultValue={actionState.payload?.get("confirmPassword") as string}
        type="password"
      />
      <FieldError actionState={actionState} name="confirmPassword" /> */}

      <input type="hidden" name="slotId" value={searchParams.slotId} />

      <SubmitButton label={t("register")} />
    </Form>
  )
}

export { SignUpForm }
