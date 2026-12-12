import { sendSystemEmail } from "@/features/email-content/emails/send-system-email"
import { slotBookPath, slotsPath } from "@/paths"
import { getBaseUrl } from "@/utils/url"

type sendWelcomeEmailArgs = {
  username: string
  organizationName: string
  email: string
  slotId?: string
}
export const sendWelcomeEmail = async (args: sendWelcomeEmailArgs) => {
  const { username, organizationName, email, slotId = undefined } = args

  // one link: the slot chosen before sign-up (e.g. from the goa snippet), else "Kurse buchen"
  const bookingLink = getBaseUrl() + (slotId ? slotBookPath(slotId) : slotsPath())

  return await sendSystemEmail({
    type: "welcome",
    to: email,
    variables: { username, email, ...(organizationName ? { organization: organizationName } : {}) },
    links: { bookingLink },
  })
}
