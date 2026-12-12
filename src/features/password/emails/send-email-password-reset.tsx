import { sendSystemEmail } from "@/features/email-content/emails/send-system-email"

export const sendEmailPasswordReset = async (username: string, email: string, passwordResetLink: string) => {
  return await sendSystemEmail({
    type: "password-reset",
    to: email,
    variables: { username },
    links: { resetLink: passwordResetLink },
  })
}
