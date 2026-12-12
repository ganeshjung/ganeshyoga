import { getTranslations } from "next-intl/server"
import { SearchParams } from "nuqs"
import { searchParamsCache } from "@/app/[locale]/(gaa)/book-slot/_nuqs/search-params"
import { CardCompact } from "@/components/card-compact"
import { PasswordResetForm } from "@/features/password/components/password-reset-form"

type PasswordResetPageProps = {
  params: Promise<{
    tokenId: string
  }>
  searchParams: Promise<SearchParams>
}

const PasswordResetPage = async ({ params, searchParams }: PasswordResetPageProps) => {
  const { tokenId } = await params
  const { slotId } = await searchParamsCache.parse(searchParams)
  const t = await getTranslations("PasswordResetPage")

  return (
    <div className="flex-1 flex flex-col justify-center items-center">
      <CardCompact
        title={t("title")}
        description={t("description")}
        className="w-full max-w-105 animate-fade-from-top"
        content={<PasswordResetForm tokenId={tokenId} slotId={slotId} />}
      />
    </div>
  )
}

export default PasswordResetPage
