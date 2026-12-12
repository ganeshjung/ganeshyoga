import { LucidePen } from "lucide-react"
import { getTranslations } from "next-intl/server"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Link } from "@/i18n/navigation"
import { emailContentEditPath } from "@/paths"
import { EMAIL_LOCALES, EMAIL_TYPES } from "../definitions"
import { getCustomizedEmailContents } from "../queries/get-email-content"

type EmailContentListProps = {
  organizationId: string
}

const EmailContentList = async ({ organizationId }: EmailContentListProps) => {
  const t = await getTranslations("EmailContentsPage")
  const tTypes = await getTranslations("EmailContentTypes")
  const customized = new Set(
    (await getCustomizedEmailContents(organizationId)).map((row) => `${row.key}:${row.locale}`),
  )

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("type")}</TableHead>
          {EMAIL_LOCALES.map((locale) => (
            <TableHead key={locale}>{locale.toUpperCase()}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {EMAIL_TYPES.map((type) => (
          <TableRow key={type}>
            <TableCell>
              <div className="font-medium">{tTypes(type)}</div>
              <div className="text-xs text-muted-foreground">{tTypes(`${type}-description`)}</div>
            </TableCell>
            {EMAIL_LOCALES.map((locale) => {
              const isCustomized = customized.has(`${type}:${locale}`)
              return (
                <TableCell key={locale}>
                  <div className="flex items-center gap-2">
                    <Badge variant={isCustomized ? "default" : "outline"}>
                      {isCustomized ? t("customized") : t("default")}
                    </Badge>
                    <Button variant="outline" size="icon" asChild>
                      <Link
                        href={emailContentEditPath(organizationId, type, locale)}
                        aria-label={`${t("edit")}: ${tTypes(type)} ${locale.toUpperCase()}`}
                      >
                        <LucidePen className="w-4 h-4" />
                      </Link>
                    </Button>
                  </div>
                </TableCell>
              )
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export { EmailContentList }
