import { LucidePlus } from "lucide-react"
import { SearchParams } from "nuqs"
// import { redirect } from "next/navigation"
import { Suspense } from "react"
import { searchParamsCache } from "@/app/[locale]/(gaa)/book-slot/_nuqs/search-params"
import { Heading } from "@/components/heading"
import { Spinner } from "@/components/spinner"
import { Button } from "@/components/ui/button"
import { isSingleOrganizationMode } from "@/features/configuration/queries/is-single-organization-mode"
import { OrganizationList } from "@/features/organization/components/organization-list"
import { getOrganizationsByUser } from "@/features/organization/queries/get-organizations-by-user"
import { Link, redirect } from "@/i18n/navigation"
import { onboardingPath, organizationsPath, slotBookPath, slotsPath } from "@/paths"

type SelectActiveOrganizationPageProps = {
  params: Promise<{ locale: string }>
  searchParams: Promise<SearchParams>
}

const SelectActiveOrganizationPage = async ({ params, searchParams }: SelectActiveOrganizationPageProps) => {
  const { locale } = await params
  const parsedSearchParams = await searchParamsCache.parse(searchParams)
  const organizations = await getOrganizationsByUser()

  const hasActive = organizations.some((organization) => {
    return organization.membershipByUser.isActive
  })

  if (hasActive) {
    if (isSingleOrganizationMode()) {
      if (parsedSearchParams.slotId) {
        return redirect({ href: slotBookPath(parsedSearchParams.slotId), locale })
      }
      return redirect({ href: slotsPath(), locale })
    }
    return redirect({ href: organizationsPath(), locale })
  }

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading
        title="Select Your Yoga Studio"
        description="Pick your Yoga-Studio to work with"
        actions={
          <Button asChild>
            <Link href={onboardingPath()}>
              <LucidePlus className="w-4 h-4" />
              Create Organization
            </Link>
          </Button>
        }
      />

      <Suspense fallback={<Spinner />}>
        <OrganizationList limitedAccess />
      </Suspense>
    </div>
  )
}

export default SelectActiveOrganizationPage
