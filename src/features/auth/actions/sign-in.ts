"use server"
import { getLocale, getTranslations } from "next-intl/server"
import { z } from "zod"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { deleteSessionCookie, setSessionCookie } from "@/features/auth/utils/session-cookie"
import { getActiveMembership } from "@/features/membership/queries/get-active-membership"
import { verifyPasswordHash } from "@/features/password/utils/hash-and-verify"
import { toSlotId } from "@/features/slot/utils/to-slot-id"
import { redirect } from "@/i18n/navigation"
import { createSession, invalidateSession } from "@/lib/lucia"
import { prisma } from "@/lib/prisma"
import { slotBookPath, slotsPath } from "@/paths"
import { generateRandomToken } from "@/utils/crypto"

export const signIn = async (_actionState: ActionState, formData: FormData) => {
  const t = await getTranslations("signIn")

  const signInSchema = z.object({
    email: z
      .string()
      .min(1, { message: t("MESSAGE-Is-required") })
      .max(191)
      .email({ message: t("MESSAGE-Invalid-email") }),
    password: z
      .string()
      .min(6, { message: t("MESSAGE-Password-length-at-least-6-characters") })
      .max(191),
    slotId: z.string().optional().transform(toSlotId),
    // checkbox "Auf diesem Gerät eingeloggt bleiben", sent as "on" when checked
    rememberMe: z
      .string()
      .optional()
      .transform((value) => value === "on"),
  })
  let outerSlotId = ""
  try {
    const { email, password, slotId, rememberMe } = signInSchema.parse(Object.fromEntries(formData))

    outerSlotId = slotId
    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      return toActionState("ERROR", t("ERROR-Incorrect-email-or-password"), formData)
    }

    const validPassword = await verifyPasswordHash(user.passwordHash, password)

    if (!validPassword) {
      return toActionState("ERROR", t("ERROR-Incorrect-email-or-password"), formData)
    }

    const sessionToken = generateRandomToken()
    const session = await createSession(sessionToken, user.id, rememberMe)

    await setSessionCookie(sessionToken, rememberMe)

    //  activeMembership is blocked
    const activeMembership = await getActiveMembership()

    if (activeMembership && activeMembership.isBlocked) {
      await invalidateSession(session.id)
      await deleteSessionCookie()
      return toActionState("ERROR", t("ERROR-Your-membership-is-blocked"), formData)
    }
  } catch (error) {
    return fromErrorToActionState(error, formData)
  }

  if (!outerSlotId || outerSlotId.length === 0) {
    return redirect({ href: slotsPath(), locale: await getLocale() })
  }

  return redirect({ href: slotBookPath(outerSlotId), locale: await getLocale() })
}
