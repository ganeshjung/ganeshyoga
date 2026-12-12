import { sendSystemEmail } from "@/features/email-content/emails/send-system-email"

export const sendEmailVerification = async (
  username: string,
  email: string,
  verificationLink: string,
  verificationCode: string,
) => {
  return await sendSystemEmail({
    type: "email-verification",
    to: email,
    variables: { username, code: verificationCode },
    links: { verificationLink },
  })
}
