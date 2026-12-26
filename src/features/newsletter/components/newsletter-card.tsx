"use client"

import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { updateNewsletterSubscription } from "../actions/update-newsletter-subscription"
import { NewsletterStatus } from "../queries/get-newsletter-status"

type NewsletterCardProps = {
  status: NewsletterStatus
}

// "Mein Profil": newsletter on/off, the state comes from MailerLite
const NewsletterCard = ({ status }: NewsletterCardProps) => {
  const t = useTranslations("NewsletterCard")
  const router = useRouter()
  const [subscribed, setSubscribed] = useState(status === "subscribed")
  const [isPending, startTransition] = useTransition()

  const handleChecked = (checked: boolean) => {
    startTransition(async () => {
      const result = await updateNewsletterSubscription(checked)
      if (result.status === "SUCCESS") {
        setSubscribed(checked)
        toast.success(result.message)
        router.refresh()
      } else {
        toast.error(result.message)
      }
    })
  }

  return (
    <Card className="w-full max-w-145">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        {status === "unavailable" ? (
          <div className="text-muted-foreground md:text-sm">{t("unavailable")}</div>
        ) : (
          <div className="flex items-center gap-x-2">
            <Checkbox
              id="newsletter"
              checked={subscribed}
              disabled={isPending}
              onCheckedChange={(checked) => handleChecked(checked === true)}
            />
            <Label htmlFor="newsletter">{t("subscribe")}</Label>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export { NewsletterCard }
