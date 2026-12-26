import { isMailerLiteConfigured, subscribeToNewsletter } from "@/lib/mailerlite"
import { prisma } from "@/lib/prisma"

// After the email address is verified: subscribes a user who ticked the newsletter box at
// sign-up. The verification code confirmed the address and the newsletter consent (the
// verification email says so). A MailerLite error is logged and does not stop the sign-up.
export const applyNewsletterRequest = async (userId: string) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user || !user.emailVerified || !user.newsletterRequestedAt || !isMailerLiteConfigured()) return
    await subscribeToNewsletter(user.email, user.username, user.newsletterRequestedAt)
  } catch (error) {
    console.error(`applyNewsletterRequest: user ${userId}`, error)
  }
}
