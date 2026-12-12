"use server"
import { getTranslations } from "next-intl/server"
import { SearchParams } from "nuqs"
import { CardCompact } from "@/components/card-compact"
import { getAuth } from "@/features/auth/actions/get-auth"
import { EmailVerificationForm } from "@/features/auth/components/email-verification-form"
import { EmailVerificationResendForm } from "@/features/auth/components/email-verification-resend-form"
import { searchParamsCache } from "../book-slot/_nuqs/search-params"

type EmailVerificationPageProps = {
  searchParams: Promise<SearchParams>
}
const EmailVerificationPage = async ({ searchParams }: EmailVerificationPageProps) => {
  const t = await getTranslations("EmailVerificationPage")
  const parsedSearchParams = await searchParamsCache.parse(searchParams)
  const { user } = await getAuth()
  return (
    <div className="flex-1 flex flex-col justify-center items-center">
      <CardCompact
        title={t("title")}
        description={t("description")}
        className="w-full max-w-105 animate-fade-from-top"
        content={
          <div className="flex flex-col gap-y-2">
            <EmailVerificationForm searchParams={parsedSearchParams} />
            {!user?.emailVerified ? <EmailVerificationResendForm slotId={parsedSearchParams.slotId} /> : null}
          </div>
        }
      />
    </div>
  )
}

export default EmailVerificationPage
