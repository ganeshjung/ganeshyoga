import { sendSystemEmail } from "@/features/email-content/emails/send-system-email"

export const sendEmailInvitation = async (
  username: string,
  organizationName: string,
  email: string,
  emailInvitationLink: string,
  organizationId?: string,
) => {
  return await sendSystemEmail({
    type: "invitation",
    to: email,
    organizationId,
    variables: { inviter: username, organization: organizationName },
    links: { invitationLink: emailInvitationLink },
  })
}
