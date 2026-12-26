import { getSubscriber, isMailerLiteConfigured } from "@/lib/mailerlite"

// "subscribed": gets the newsletter; "not-subscribed": does not (never, unsubscribed, bounced, ...);
// "unavailable": MailerLite not configured or not reachable
export type NewsletterStatus = "subscribed" | "not-subscribed" | "unavailable"

export const getNewsletterStatus = async (email: string): Promise<NewsletterStatus> => {
  if (!isMailerLiteConfigured()) return "unavailable"
  try {
    const subscriber = await getSubscriber(email)
    return subscriber && subscriber.status === "active" ? "subscribed" : "not-subscribed"
  } catch (error) {
    console.error("getNewsletterStatus", error)
    return "unavailable"
  }
}
