"use server"

import { revalidatePath } from "next/cache"
import { getTranslations } from "next-intl/server"
import z from "zod"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { getAdminOrRedirect } from "@/features/membership/queries/get-admin-or-redirect"
import { getOrganization } from "@/features/organization/queries/get-organization"
import { prisma } from "@/lib/prisma"
import { invitationsPath } from "@/paths"
import { sendEmailInvitation } from "../emails/send-email-invitation"
import { generateInvitationLink } from "../utils/generate-invitation-link"

const createInvitationSchema = z.object({
  email: z.string().min(1, { message: "is required" }).max(191).email(),
})

export const createInvitation = async (organizationId: string, _actionState: ActionState, formData: FormData) => {
  const { user } = await getAdminOrRedirect(organizationId)
  const t = await getTranslations("createInvitation")

  try {
    const { email } = createInvitationSchema.parse({
      email: formData.get("email"),
    })

    const targetMembership = await prisma.membership.findFirst({
      where: {
        organizationId,
        user: {
          email,
        },
      },
    })

    if (targetMembership) {
      return toActionState("ERROR", t("ERROR-User-is-already-a-member-of-this-organization"))
    }

    const emailInvitationLink = await generateInvitationLink(organizationId, email, user.id)

    const organization = await getOrganization(organizationId)
    if (!organization) {
      return toActionState("ERROR", t("ERROR-organization-not-found"))
    }

    await sendEmailInvitation(user.username, organization.name, email, emailInvitationLink, organization.id)
  } catch (error) {
    return fromErrorToActionState(error)
  }

  revalidatePath(invitationsPath(organizationId))

  return toActionState("SUCCESS", t("SUCCESS-User-invited-to-organization"))
}
