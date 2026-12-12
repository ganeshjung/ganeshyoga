import { getTranslations } from "next-intl/server"
import { Suspense } from "react"
import { Heading } from "@/components/heading"
import { Spinner } from "@/components/spinner"
import { EmailContentList } from "@/features/email-content/components/email-content-list"
import { getOrganization } from "@/features/organization/queries/get-organization"
import { OrganizationTabs } from "../_navigation/tabs"

type EmailContentsPageProps = {
  params: Promise<{
    organizationId: string
  }>
}

const EmailContentsPage = async ({ params }: EmailContentsPageProps) => {
  const t = await getTranslations("EmailContentsPage")
  const { organizationId } = await params
  const organization = await getOrganization(organizationId)

  if (!organization) {
    return <p className="px-8">{t("ERROR-organization-not-found")}</p>
  }

  return (
    <div className="flex1 flex flex-col gap-y-8">
      <Heading title={t("title")} description={t("description")} tabs={<OrganizationTabs />} />

      <Suspense fallback={<Spinner />}>
        <EmailContentList organizationId={organizationId} />
      </Suspense>
    </div>
  )
}

export default EmailContentsPage
