"use server"
import { getLocale, getTranslations } from "next-intl/server"
import { z } from "zod"
import { setCookieByKey } from "@/actions/cookies"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { toSlotId } from "@/features/slot/utils/to-slot-id"
import { redirect } from "@/i18n/navigation"
import { prisma } from "@/lib/prisma"
import { signInPath } from "@/paths"
import { hashToken } from "@/utils/crypto"
import { hashPassword } from "../utils/hash-and-verify"

export const passwordReset = async (tokenId: string, _actionState: ActionState, formData: FormData) => {
  const t = await getTranslations("passwordReset")

  const passwordResetSchema = z
    .object({
      password: z
        .string()
        .min(6, { message: t("MESSAGE-Password-length-at-least-6-characters") })
        .max(191),
      confirmPassword: z
        .string()
        .min(6, { message: t("MESSAGE-Password-length-at-least-6-characters") })
        .max(191),
    })
    .superRefine(({ password, confirmPassword }, ctx) => {
      if (password !== confirmPassword) {
        ctx.addIssue({
          code: "custom",
          message: t("MESSAGE-Passwords-do-not-match"),
          path: ["confirmPassword"],
        })
      }
    })

  try {
    const { password } = passwordResetSchema.parse({
      password: formData.get("password"),
      confirmPassword: formData.get("confirmPassword"),
    })

    const tokenHash = hashToken(tokenId)

    const passwordResetToken = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    })

    if (passwordResetToken) {
      await prisma.passwordResetToken.delete({
        where: { tokenHash },
      })
    }

    if (!passwordResetToken || Date.now() > passwordResetToken.expiresAt.getTime()) {
      return toActionState("ERROR", t("ERROR-Expired-or-invalid-verification-token"), formData)
    }

    const passwordHash = await hashPassword(password)

    await prisma.session.deleteMany({
      where: { userId: passwordResetToken.userId },
    })

    await prisma.user.update({
      where: {
        id: passwordResetToken.userId,
      },
      data: {
        passwordHash,
      },
    })
  } catch (error) {
    return fromErrorToActionState(error, formData)
  }
  await setCookieByKey("toast", t("SUCCESS-Successfully-reset-password"))

  // back to sign-in; with a slotId the sign-in then continues to that slot
  return redirect({ href: signInPath(toSlotId(formData.get("slotId") as string)), locale: await getLocale() })
}
