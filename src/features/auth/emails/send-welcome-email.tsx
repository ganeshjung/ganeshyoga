import { sendSystemEmail } from "@/features/email-content/emails/send-system-email"
import { signInPath } from "@/paths"
import { getBaseUrl } from "@/utils/url"

type sendWelcomeEmailArgs = {
  username: string
  organizationName: string
  email: string
  slotId?: string
}
export const sendWelcomeEmail = async (args: sendWelcomeEmailArgs) => {
  const { username, organizationName, email, slotId = undefined } = args

  // the sign-in page; with the slot chosen before sign-up (e.g. from the goa snippet),
  // sign-in leads on to that slot
  const signInLink = getBaseUrl() + signInPath(slotId)

  return await sendSystemEmail({
    type: "welcome",
    to: email,
    variables: { username, email, ...(organizationName ? { organization: organizationName } : {}) },
    links: { signInLink },
  })
}
