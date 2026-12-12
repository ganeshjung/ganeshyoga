"use server"
import { getTranslations } from "next-intl/server"
import { z } from "zod"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { toSlotId } from "@/features/slot/utils/to-slot-id"
import { prisma } from "@/lib/prisma"
import { sendEmailPasswordReset } from "../emails/send-email-password-reset"
import { generatePasswordResetLink } from "../utils/generate-password-reset-link"

export const passwordForgot = async (_actionState: ActionState, formData: FormData) => {
  const t = await getTranslations("passwordForgot")
  const passwordForgotSchema = z.object({
    email: z
      .string()
      .min(1, { message: t("MESSAGE-Is-required") })
      .max(191)
      .email({ message: "MESSAGE-Invalid-email" }),
  })
  try {
    const { email } = passwordForgotSchema.parse({ email: formData.get("email") })

    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      return toActionState("ERROR", t("ERROR-Incorrect-email"), formData)
    }

    const passwordResetLink = await generatePasswordResetLink(user.id, toSlotId(formData.get("slotId") as string))

    await sendEmailPasswordReset(user.username, user.email, passwordResetLink)
  } catch (error) {
    return fromErrorToActionState(error, formData)
  }
  return toActionState("SUCCESS", t("SUCCESS-Check-your-email-for-a-reset-link"))
}
