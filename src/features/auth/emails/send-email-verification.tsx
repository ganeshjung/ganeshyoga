import { getTranslations } from "next-intl/server"
import { EmailBlock } from "@/features/email-content/document"
import { sendSystemEmail } from "@/features/email-content/emails/send-system-email"

export const sendEmailVerification = async (
  username: string,
  email: string,
  verificationLink: string,
  verificationCode: string,
  // newsletter box ticked at sign-up: the code also confirms the newsletter subscription
  newsletterRequested = false,
) => {
  const t = await getTranslations("sendEmailVerification")
  const appendix: EmailBlock[] = newsletterRequested
    ? [{ type: "paragraph", content: [{ type: "text", text: t("newsletter-note") }] }]
    : []

  return await sendSystemEmail({
    type: "email-verification",
    to: email,
    variables: { username, code: verificationCode },
    links: { verificationLink },
    appendix,
  })
}
