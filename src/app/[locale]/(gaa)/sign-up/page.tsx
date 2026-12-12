import { getTranslations } from "next-intl/server"
import { SearchParams } from "nuqs"
import { CardCompact } from "@/components/card-compact"
import { SignUpForm } from "@/features/auth/components/sign-up-form"
import { Link } from "@/i18n/navigation"
import { signInPath } from "@/paths"
import { searchParamsCache } from "../book-slot/_nuqs/search-params"

type SignUpPageProps = {
  searchParams: Promise<SearchParams>
}

const SignUpPage = async ({ searchParams }: SignUpPageProps) => {
  const t = await getTranslations("SignUpPage")
  const parsedSearchParams = await searchParamsCache.parse(searchParams)
  return (
    <div className="flex-1 flex flex-col justify-center items-center">
      <CardCompact
        title={t("title")}
        description={t("description")}
        className="w-full max-w-105 animate-fade-from-top"
        content={<SignUpForm searchParams={parsedSearchParams} />}
        footer={
          <Link className="text-sm text-muted-foreground" href={signInPath(parsedSearchParams.slotId)}>
            {t("have-an-account")}
          </Link>
        }
      />
    </div>
  )
}

export default SignUpPage
