"use server"

import { Invitation } from "@prisma/client"
import { PrismaClientKnownRequestError } from "@prisma/internal/prismaNamespace"
import { getLocale, getTranslations } from "next-intl/server"
import { z } from "zod"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { hashPassword } from "@/features/password/utils/hash-and-verify"
import { toSlotId } from "@/features/slot/utils/to-slot-id"
import { redirect } from "@/i18n/navigation"
import { createSession } from "@/lib/lucia"
import { prisma } from "@/lib/prisma"
import { emailVerificationLinkPath, slotBookPath, slotsPath } from "@/paths"
import { generateRandomToken } from "@/utils/crypto"
import { getBaseUrl } from "@/utils/url"
import { sendEmailVerification } from "../emails/send-email-verification"
import { generateEmailVerificationCode } from "../utils/generate-email-verification-code"
import { setSessionCookie } from "../utils/session-cookie"

export const signUp = async (_actionState: ActionState, formData: FormData) => {
  const t = await getTranslations("signUp")

  const signUpSchema = z.object({
    username: z
      .string()
      .min(1, { message: t("MESSAGE-Is-required") })
      .max(191),
    // .refine((value) => !value.includes(" "), t("MESSAGE-Username-cannot-contain-spaces"))
    email: z
      .string()
      .min(1, { message: t("MESSAGE-Is-required") })
      .max(191)
      .email(),
    password: z
      .string()
      .min(6, { message: t("MESSAGE-Password-length-at-least-6-characters") })
      .max(191),
    slotId: z.string().optional().transform(toSlotId),
    // newsletter box, sent as "on" when ticked; the subscription follows the email verification
    newsletter: z
      .string()
      .optional()
      .transform((value) => value === "on"),
    // confirmPassword: z.string().min(6).max(191),
  })
  // .superRefine(({ password, confirmPassword }, ctx) => {
  //   if (password !== confirmPassword) {
  //     ctx.addIssue({
  //       code: "custom",
  //       message: "Passwords do not match",
  //       path: ["confirmPassword"],
  //     })
  //   }
  // })
  let outerSlotId = ""
  try {
    const { username, email, password, slotId, newsletter } = signUpSchema.parse(Object.fromEntries(formData))

    outerSlotId = slotId
    const passwordHash = await hashPassword(password)
    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
        newsletterRequestedAt: newsletter ? new Date() : null,
      },
    })

    const invitations: Invitation[] = await prisma.invitation.findMany({
      where: {
        email,
      },
    })
    await prisma.$transaction([
      prisma.invitation.deleteMany({
        where: {
          email,
        },
      }),

      prisma.membership.createManyAndReturn({
        data: invitations.map((invitation) => ({
          organizationId: invitation.organizationId,
          userId: user.id,
          isActive: false,
          roleSet: {
            create: {},
          },
        })),
      }),
    ])

    const verificationCode = await generateEmailVerificationCode(user.id, email)
    const verificationLink = getBaseUrl() + emailVerificationLinkPath(user.id, user.email, verificationCode, slotId)
    await sendEmailVerification(user.username, user.email, verificationLink, verificationCode, newsletter)

    const sessionToken = generateRandomToken()
    // short session after sign-up; "eingeloggt bleiben" is offered only at sign-in
    await createSession(sessionToken, user.id, false)

    await setSessionCookie(sessionToken, false)
  } catch (error) {
    if (error instanceof PrismaClientKnownRequestError) {
      return toActionState("ERROR", t("ERROR-Either-email-or-username-is-already-in-use"), formData)
    }

    return fromErrorToActionState(error, formData)
  }

  if (!outerSlotId || outerSlotId.length === 0) {
    return redirect({ href: slotsPath(), locale: await getLocale() })
  }

  return redirect({ href: slotBookPath(outerSlotId), locale: await getLocale() })
}
