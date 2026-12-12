import { getTranslations } from "next-intl/server"
import { SearchParams } from "nuqs"
import { CardCompact } from "@/components/card-compact"
import { SignInForm } from "@/features/auth/components/sign-in-form"
import { Link } from "@/i18n/navigation"
import { passwordForgotPath, signUpPath } from "@/paths"
import { searchParamsCache } from "../book-slot/_nuqs/search-params"

type SignInPageProps = {
  searchParams: Promise<SearchParams>
}

const SignInPage = async ({ searchParams }: SignInPageProps) => {
  const t = await getTranslations("SignInPage")
  const parsedSearchParams = await searchParamsCache.parse(searchParams)
  return (
    <div className="flex-1 flex flex-col justify-center items-center">
      <CardCompact
        title={t("title")}
        description={t("description")}
        className="w-full max-w-105 animate-fade-from-top"
        content={<SignInForm searchParams={parsedSearchParams} />}
        footer={
          <div className="flex-1 flex justify-between">
            <Link className="text-sm text-muted-foreground" href={signUpPath(parsedSearchParams.slotId)}>
              {t("no-account-yet")}
            </Link>
            <Link className="text-sm text-muted-foreground" href={passwordForgotPath(parsedSearchParams.slotId)}>
              {t("forgot-password")}
            </Link>
          </div>
        }
      />
    </div>
  )
}

export default SignInPage
