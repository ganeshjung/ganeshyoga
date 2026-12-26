"use server"
import { getLocale, getTranslations } from "next-intl/server"
import { z } from "zod"
import { setCookieByKey } from "@/actions/cookies"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { setSessionCookie } from "@/features/auth/utils/session-cookie"
import { isSingleOrganizationMode } from "@/features/configuration/queries/is-single-organization-mode"
import { applyNewsletterRequest } from "@/features/newsletter/utils/apply-newsletter-request"
import { getSingleOrganization } from "@/features/organization/queries/get-single-organization"
import { toSlotId } from "@/features/slot/utils/to-slot-id"
import { redirect } from "@/i18n/navigation"
import { createSession } from "@/lib/lucia"
import { prisma } from "@/lib/prisma"
import { slotBookPath, slotsPath } from "@/paths"
import { generateRandomToken } from "@/utils/crypto"
import { sendWelcomeEmail } from "../emails/send-welcome-email"
import { getAuthOrRedirect } from "../queries/get-auth-or-redirect"
import { validateEmailVerificationCode } from "../utils/validate-email-verification-code"

const emailVerificationSchema = z.object({
  code: z.string().length(8),
  slotId: z.string().optional().transform(toSlotId),
})

export const emailVerification = async (_actionState: ActionState, formData: FormData) => {
  const { user } = await getAuthOrRedirect({
    checkEmailVerified: false,
    checkOrganization: false,
    checkActiveOrganization: false,
  })
  const t = await getTranslations("emailVerification")
  let outerSlotId: string | undefined
  try {
    const { code, slotId } = emailVerificationSchema.parse(Object.fromEntries(formData))

    outerSlotId = slotId
    const validCode = await validateEmailVerificationCode(user.id, user.email, code)

    if (!validCode) {
      return toActionState("ERROR", t("ERROR-Invalid-or-expired-code"))
    }

    await prisma.session.deleteMany({
      where: { userId: user.id },
    })

    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true },
    })
    // newsletter box ticked at sign-up: subscribe now that the address is confirmed
    await applyNewsletterRequest(user.id)

    if (isSingleOrganizationMode()) {
      const organization = await getSingleOrganization()
      await sendWelcomeEmail({
        username: user.username,
        organizationName: organization ? organization.name : "",
        email: user ? user.email : "",
        slotId,
      })
    }

    const sessionToken = generateRandomToken()
    // short session after sign-up; "eingeloggt bleiben" is offered only at sign-in
    await createSession(sessionToken, user.id, false)

    await setSessionCookie(sessionToken, false)
  } catch (error) {
    return fromErrorToActionState(error, formData)
  }
  await setCookieByKey("toast", "Email verified")
  if (!outerSlotId || outerSlotId.length === 0) {
    return redirect({ href: slotsPath(), locale: await getLocale() })
  }

  return redirect({ href: slotBookPath(outerSlotId), locale: await getLocale() })
}
