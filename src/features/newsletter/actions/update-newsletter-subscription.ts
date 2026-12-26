"use server"

import { revalidatePath } from "next/cache"
import { getTranslations } from "next-intl/server"
import { toActionState } from "@/components/form/utils/to-action-state"
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect"
import { isMailerLiteConfigured, subscribeToNewsletter, unsubscribeFromNewsletter } from "@/lib/mailerlite"
import { accountProfilePath } from "@/paths"

// "Mein Profil": the signed-in user (verified email address) subscribes or unsubscribes.
export const updateNewsletterSubscription = async (subscribe: boolean) => {
  const { user } = await getAuthOrRedirect()
  const t = await getTranslations("updateNewsletterSubscription")

  if (!isMailerLiteConfigured()) {
    return toActionState("ERROR", t("ERROR-unavailable"))
  }
  try {
    if (subscribe) {
      await subscribeToNewsletter(user.email, user.username, new Date())
    } else {
      await unsubscribeFromNewsletter(user.email)
    }
  } catch (error) {
    console.error("updateNewsletterSubscription", error)
    return toActionState("ERROR", t("ERROR-unavailable"))
  }

  revalidatePath(accountProfilePath())
  return toActionState("SUCCESS", subscribe ? t("SUCCESS-subscribed") : t("SUCCESS-unsubscribed"))
}
