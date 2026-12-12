"use client"

import {
  LucideHome,
  LucideKeyRound,
  LucideMail,
  LucideMailOpen,
  LucidePersonStanding,
  LucideUsersRound,
} from "lucide-react"
import { useParams, usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { isSingleOrganizationMode } from "@/features/configuration/queries/is-single-organization-mode"
import { Link } from "@/i18n/navigation"
import {
  credentialsPath,
  emailContentsPath,
  instructorsPath,
  invitationsPath,
  locationsPath,
  membershipsPath,
} from "@/paths"

const OrganizationTabs = () => {
  const t = useTranslations("OrganizationTabs")
  const params = useParams<{ organizationId: string }>()
  const pathName = usePathname()

  const membershipTextLabel = <div className="hidden md:flex">{t("memberships")}</div>
  const membershipIconLabel = <LucideUsersRound className="md:hidden w-4 h-4"></LucideUsersRound>

  const invitationsTextLabel = <div className="hidden md:flex">{t("invitations")}</div>
  const invitationsIconLabel = <LucideMail className="md:hidden w-4 h-4"></LucideMail>

  const credentialsTextLabel = <div className="hidden md:flex">{t("credentials")}</div>
  const credentialsIconLabel = <LucideKeyRound className="md:hidden w-4 h-4"></LucideKeyRound>

  const instructorsTextLabel = <div className="hidden md:flex">{t("instructors")}</div>
  const instructorsIconLabel = <LucidePersonStanding className="md:hidden w-4 h-4"></LucidePersonStanding>

  const locationsTextLabel = <div className="hidden md:flex">{t("locations")}</div>
  const locationsIconLabel = <LucideHome className="md:hidden w-4 h-4"></LucideHome>

  const emailsTextLabel = <div className="hidden md:flex">{t("emails")}</div>
  const emailsIconLabel = <LucideMailOpen className="md:hidden w-4 h-4"></LucideMailOpen>

  // invitations are not shown in single organization mode
  const gridCols = isSingleOrganizationMode() ? "grid-cols-5" : "grid-cols-6"

  return (
    <Tabs className="mt-2" value={pathName.split("/").at(-1)}>
      <TabsList className={`grid ${gridCols} rounded-x4 p-1 bg-secondary dark:bg-neutral-800`}>
        <TabsTrigger
          className="rounded-x4 sm:text-sm data-[state=active]:bg-white data-[state=active]:text-neutral-900 text-white dark:data-[state=active]:bg-neutral-700 dark:data-[state=active]:text-neutral-100"
          value="memberships"
          asChild
        >
          <Link href={membershipsPath(params.organizationId)}>
            {membershipIconLabel} {membershipTextLabel}
          </Link>
        </TabsTrigger>
        {isSingleOrganizationMode() ? null : (
          <TabsTrigger
            className="rounded-x4 sm:text-sm data-[state=active]:bg-white data-[state=active]:text-neutral-900 text-white dark:data-[state=active]:bg-neutral-700 dark:data-[state=active]:text-neutral-100"
            value="invitations"
            asChild
          >
            <Link href={invitationsPath(params.organizationId)}>
              {invitationsTextLabel} {invitationsIconLabel}
            </Link>
          </TabsTrigger>
        )}
        <TabsTrigger
          className="rounded-x4 sm:text-sm data-[state=active]:bg-white data-[state=active]:text-neutral-900 text-white dark:data-[state=active]:bg-neutral-700 dark:data-[state=active]:text-neutral-100"
          value="credentials"
          asChild
        >
          <Link href={credentialsPath(params.organizationId)}>
            {credentialsTextLabel} {credentialsIconLabel}
          </Link>
        </TabsTrigger>
        <TabsTrigger
          className="rounded-x4 sm:text-sm data-[state=active]:bg-white data-[state=active]:text-neutral-900 text-white dark:data-[state=active]:bg-neutral-700 dark:data-[state=active]:text-neutral-100"
          value="instructors"
          asChild
        >
          <Link href={instructorsPath(params.organizationId)}>
            {instructorsTextLabel} {instructorsIconLabel}
          </Link>
        </TabsTrigger>
        <TabsTrigger
          className="rounded-x4 sm:text-sm data-[state=active]:bg-white data-[state=active]:text-neutral-900 text-white dark:data-[state=active]:bg-neutral-700 dark:data-[state=active]:text-neutral-100"
          value="locations"
          asChild
        >
          <Link href={locationsPath(params.organizationId)}>
            {locationsTextLabel} {locationsIconLabel}
          </Link>
        </TabsTrigger>
        <TabsTrigger
          className="rounded-x4 sm:text-sm data-[state=active]:bg-white data-[state=active]:text-neutral-900 text-white dark:data-[state=active]:bg-neutral-700 dark:data-[state=active]:text-neutral-100"
          value="emails"
          asChild
        >
          <Link href={emailContentsPath(params.organizationId)}>
            {emailsTextLabel} {emailsIconLabel}
          </Link>
        </TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

export { OrganizationTabs }
