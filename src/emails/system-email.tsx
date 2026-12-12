// Preview of the system emails with their default texts: npm run email
// (the texts a studio saved under "Studio verwalten" > "E-Mails" are not shown here)
import { getDefaultEmailContent } from "@/features/email-content/defaults"
import { EMAIL_DEFINITIONS, EmailLocale, EmailType } from "@/features/email-content/definitions"
import { EmailDocument } from "@/features/email-content/render"

type SystemEmailPreviewProps = {
  type: EmailType
  locale: EmailLocale
}

const SystemEmail = ({ type, locale }: SystemEmailPreviewProps) => {
  const { content } = getDefaultEmailContent(type, locale)
  const sample = EMAIL_DEFINITIONS[type].sampleValues
  return <EmailDocument doc={content} values={{ variables: sample, links: sample }} footer={sample.organization} />
}

SystemEmail.PreviewProps = { type: "welcome", locale: "de" } satisfies SystemEmailPreviewProps

export default SystemEmail
