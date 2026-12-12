import { getTranslations } from "next-intl/server"
import { SearchParams } from "nuqs"
import { CardCompact } from "@/components/card-compact"
import { PasswordForgotForm } from "@/features/password/components/password-forgot-form"
import { searchParamsCache } from "../book-slot/_nuqs/search-params"

type PasswordForgotPageProps = {
  searchParams: Promise<SearchParams>
}

const PasswordForgotPage = async ({ searchParams }: PasswordForgotPageProps) => {
  const t = await getTranslations("PasswordForgotPage")
  const { slotId } = await searchParamsCache.parse(searchParams)
  return (
    <div className="flex-1 flex flex-col justify-center items-center">
      <CardCompact
        title={t("title")}
        description={t("description")}
        className="w-full max-w-105 animate-fade-from-top"
        content={<PasswordForgotForm slotId={slotId} />}
      />
    </div>
  )
}

export default PasswordForgotPage
