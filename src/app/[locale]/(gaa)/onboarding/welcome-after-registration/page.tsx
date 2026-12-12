import { getTranslations } from "next-intl/server"
import { SearchParams } from "nuqs"
import { searchParamsCache } from "@/app/[locale]/(gaa)/book-slot/_nuqs/search-params"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { getAuth } from "@/features/auth/actions/get-auth"
import { getActiveOrganization } from "@/features/organization/queries/get-active-organization"
import { Link } from "@/i18n/navigation"
import { slotBookPath, slotsPath } from "@/paths"

type WelcomeAfterRegistrationPageProps = {
  searchParams: Promise<SearchParams>
}

const WelcomeAfterRegistrationPage = async ({ searchParams }: WelcomeAfterRegistrationPageProps) => {
  const t = await getTranslations("WelcomeAfterRegistrationPage")
  const { user } = await getAuth()
  const organization = await getActiveOrganization()
  const { slotId } = await searchParamsCache.parse(searchParams)

  // one link, like the welcome email: the chosen slot, else "Kurse buchen"
  const bookingHref = slotId ? slotBookPath(slotId) : slotsPath()

  return (
    <div className="flex-1 flex flex-col justify-center items-center">
      <Card className="md:text-sm p-4 flex-1 flex flex-col max-w-145 gap-y-2">
        <div className="font-bold text-lg forground-color: text-green-900">
          {t("welcome-text", { username: user ? user.username : "" })}!
        </div>
        <div className="text-muted-foreground">
          {t.rich("you-have-successfully-verified", {
            email: user ? user.email : "suppressed",
            organization: organization?.name ? organization.name : "suppressed",
            b: (chunks) => <span className="font-bold">{chunks}</span>,
          })}
        </div>
        <Separator className="mt-2" />
        <div className="text-muted-foreground">{t("book-text")}</div>
        <Button className="text-sm" variant={"default"} asChild>
          <Link prefetch href={bookingHref}>
            {t("book-now")}
          </Link>
        </Button>
        <Separator className="mb-2 mt-2" />
        <div className="text-muted-foreground">
          {t.rich("my-bookings-text", {
            b: (chunks) => <span className="font-bold">{chunks}</span>,
          })}
        </div>
        <Separator className="mb-2 mt-2" />
        <div className="text-muted-foreground font-bold text-lg">{t("we-hope-to-see-you", {})}</div>
      </Card>
    </div>
  )
}

export default WelcomeAfterRegistrationPage
