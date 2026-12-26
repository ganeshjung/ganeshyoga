import { getLocale } from "next-intl/server"
import { fromEmailAddress, resend } from "@/lib/resend"
import { EmailType, toEmailLocale } from "../definitions"
import { EmailBlock, fillPlaceholders } from "../document"
import { getEmailContent } from "../queries/get-email-content"
import { resolveEmailOrganization } from "../queries/resolve-email-organization"
import { EmailDocument, EmailRenderValues } from "../render"

type SendSystemEmailArgs = {
  type: EmailType
  to: string
  organizationId?: string
  locale?: string
  variables: Record<string, string>
  links?: Record<string, string>
  // blocks added after the studio's text, independent of its version (e.g. the newsletter note)
  appendix?: EmailBlock[]
}

// Sends a system email with the studio's text (or the default text), see definitions.ts.
export const sendSystemEmail = async ({
  type,
  to,
  organizationId,
  locale,
  variables,
  links = {},
  appendix = [],
}: SendSystemEmailArgs) => {
  const emailLocale = toEmailLocale(locale ?? (await getLocale()))
  const organization = await resolveEmailOrganization(organizationId)
  const { subject, content } = await getEmailContent(organization?.id, type, emailLocale)

  const values: EmailRenderValues = {
    variables: { organization: organization?.name ?? "", ...variables },
    links,
  }

  return await resend.emails.send({
    from: fromEmailAddress(),
    to,
    subject: fillPlaceholders(subject, values.variables),
    react: (
      <EmailDocument
        doc={{ ...content, content: [...content.content, ...appendix] }}
        values={values}
        footer={organization?.name}
      />
    ),
  })
}
