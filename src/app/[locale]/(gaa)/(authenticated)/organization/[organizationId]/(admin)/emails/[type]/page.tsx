import { LucideArrowLeft } from "lucide-react"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"
import { Heading } from "@/components/heading"
import { Button } from "@/components/ui/button"
import { EmailContentEditor } from "@/features/email-content/components/email-content-editor"
import { EMAIL_DEFINITIONS, EMAIL_LOCALES, isEmailType, toEmailLocale } from "@/features/email-content/definitions"
import { getEmailContent } from "@/features/email-content/queries/get-email-content"
import { Link } from "@/i18n/navigation"
import { emailContentEditPath, emailContentsPath } from "@/paths"

type EmailContentEditPageProps = {
  params: Promise<{
    organizationId: string
    type: string
  }>
  searchParams: Promise<{ locale?: string }>
}

const EmailContentEditPage = async ({ params, searchParams }: EmailContentEditPageProps) => {
  const { organizationId, type } = await params
  if (!isEmailType(type)) notFound()

  const emailLocale = toEmailLocale((await searchParams).locale)
  const t = await getTranslations("EmailContentEditPage")
  const tTypes = await getTranslations("EmailContentTypes")
  const tVariables = await getTranslations("EmailContentVariables")
  const tEditor = await getTranslations("EmailContentEditor")

  const definition = EMAIL_DEFINITIONS[type]
  const { subject, content, customized } = await getEmailContent(organizationId, type, emailLocale)
  const labels = Object.fromEntries(
    [...definition.variables, ...definition.links].map((name) => [name, tVariables(name)]),
  )

  return (
    <div className="flex1 flex flex-col gap-y-8">
      <Heading
        title={`${t("title")}: ${tTypes(type)}`}
        description={tTypes(`${type}-description`)}
        actions={
          <div className="flex flex-wrap items-center gap-4">
            <Button variant="outline" asChild>
              <Link href={emailContentsPath(organizationId)}>
                <LucideArrowLeft className="w-4 h-4" /> {t("back")}
              </Link>
            </Button>
            <div className="flex items-center gap-1" role="group" aria-label={t("language")}>
              <span className="text-sm text-muted-foreground mr-1">{t("language")}:</span>
              {EMAIL_LOCALES.map((locale) => (
                <Button key={locale} size="sm" variant={locale === emailLocale ? "default" : "outline"} asChild>
                  <Link href={emailContentEditPath(organizationId, type, locale)}>{locale.toUpperCase()}</Link>
                </Button>
              ))}
            </div>
            <span className="text-sm text-muted-foreground">
              {customized ? tEditor("customized") : tEditor("default")}
            </span>
          </div>
        }
      />

      <div className="px-8 w-full max-w-4xl">
        <EmailContentEditor
          // a new editor for every type/locale, and after a reset
          key={`${type}-${emailLocale}-${customized}`}
          organizationId={organizationId}
          type={type}
          locale={emailLocale}
          definition={definition}
          labels={labels}
          subject={subject}
          content={content}
          customized={customized}
        />
      </div>
    </div>
  )
}

export default EmailContentEditPage
