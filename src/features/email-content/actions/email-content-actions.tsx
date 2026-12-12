"use server"

import { revalidatePath } from "next/cache"
import { getLocale, getTranslations } from "next-intl/server"
import { render } from "react-email"
import { z } from "zod"
import { setCookieByKey } from "@/actions/cookies"
import { ActionState, fromErrorToActionState, toActionState } from "@/components/form/utils/to-action-state"
import { getAdminOrRedirect } from "@/features/membership/queries/get-admin-or-redirect"
import { redirect } from "@/i18n/navigation"
import { prisma } from "@/lib/prisma"
import { fromEmailAddress, resend } from "@/lib/resend"
import { emailContentEditPath, emailContentsPath } from "@/paths"
import { EMAIL_DEFINITIONS, EmailType, isEmailType, toEmailLocale } from "../definitions"
import { collectUsage, EmailDoc, fillPlaceholders, sanitizeEmailDoc } from "../document"
import { EmailDocument } from "../render"

const MAX_CONTENT_JSON_LENGTH = 500_000

type Draft = { subject: string; content: EmailDoc }

// checks type, subject, content and the required placeholders/buttons of an editor draft
const parseDraft = async (type: string, subject: unknown, contentJson: unknown): Promise<Draft> => {
  const t = await getTranslations("emailContentActions")
  const tVariables = await getTranslations("EmailContentVariables")
  if (!isEmailType(type)) throw new Error(t("ERROR-unknown-type"))

  const parsedSubject = z
    .string()
    .trim()
    .min(1, { message: t("ERROR-subject-required") })
    .max(255)
    .safeParse(subject)
  if (!parsedSubject.success) throw new Error(parsedSubject.error.issues[0].message)

  let content: EmailDoc
  try {
    if (typeof contentJson !== "string" || contentJson.length > MAX_CONTENT_JSON_LENGTH) throw new Error()
    content = sanitizeEmailDoc(JSON.parse(contentJson))
  } catch {
    throw new Error(t("ERROR-invalid-content"))
  }

  const definition = EMAIL_DEFINITIONS[type]
  const usage = collectUsage(content)
  const missing = [
    ...definition.requiredVariables.filter((name) => !usage.variables.has(name)),
    ...definition.requiredLinks.filter((name) => !usage.links.has(name)),
  ]
  if (missing.length) {
    throw new Error(t("ERROR-missing-required", { items: missing.map((name) => tVariables(name)).join(", ") }))
  }

  return { subject: parsedSubject.data, content }
}

const sampleValues = (type: EmailType, organizationName: string) => {
  const sample = { ...EMAIL_DEFINITIONS[type].sampleValues, organization: organizationName }
  return { variables: sample, links: sample }
}

export const saveEmailContent = async (
  organizationId: string,
  type: string,
  locale: string,
  _actionState: ActionState,
  formData: FormData,
) => {
  await getAdminOrRedirect(organizationId)
  const t = await getTranslations("emailContentActions")
  const emailLocale = toEmailLocale(locale)

  try {
    const { subject, content } = await parseDraft(type, formData.get("subject"), formData.get("content"))
    await prisma.emailContent.upsert({
      where: { organizationId_kind_key_locale: { organizationId, kind: "SYSTEM", key: type, locale: emailLocale } },
      create: { organizationId, kind: "SYSTEM", key: type, locale: emailLocale, subject, content },
      update: { subject, content },
    })
  } catch (error) {
    return fromErrorToActionState(error, formData)
  }

  revalidatePath(emailContentsPath(organizationId))
  return toActionState("SUCCESS", t("saved"), formData)
}

export const resetEmailContent = async (organizationId: string, type: string, locale: string) => {
  await getAdminOrRedirect(organizationId)
  const t = await getTranslations("emailContentActions")
  const emailLocale = toEmailLocale(locale)

  if (isEmailType(type)) {
    await prisma.emailContent.deleteMany({ where: { organizationId, kind: "SYSTEM", key: type, locale: emailLocale } })
  }

  revalidatePath(emailContentsPath(organizationId))
  await setCookieByKey("toast", t("reset"))
  return redirect({ href: emailContentEditPath(organizationId, type, emailLocale), locale: await getLocale() })
}

// renders the (unsaved) editor draft with sample values
export const previewEmailContent = async (
  organizationId: string,
  type: string,
  subject: string,
  contentJson: string,
): Promise<{ subject?: string; html?: string; error?: string }> => {
  const { membership } = await getAdminOrRedirect(organizationId)
  try {
    const draft = await parseDraft(type, subject, contentJson)
    const organization = await prisma.organization.findUnique({ where: { id: membership.organizationId } })
    const values = sampleValues(type as EmailType, organization?.name ?? "")
    const html = await render(<EmailDocument doc={draft.content} values={values} footer={organization?.name} />)
    return { subject: fillPlaceholders(draft.subject, values.variables), html }
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) }
  }
}

// sends the (unsaved) editor draft with sample values to the signed-in admin
export const sendTestEmailContent = async (
  organizationId: string,
  type: string,
  subject: string,
  contentJson: string,
): Promise<ActionState> => {
  const { user, membership } = await getAdminOrRedirect(organizationId)
  const t = await getTranslations("emailContentActions")
  try {
    const draft = await parseDraft(type, subject, contentJson)
    const organization = await prisma.organization.findUnique({ where: { id: membership.organizationId } })
    const values = sampleValues(type as EmailType, organization?.name ?? "")
    const result = await resend.emails.send({
      from: fromEmailAddress(),
      to: user.email,
      subject: `[Test] ${fillPlaceholders(draft.subject, values.variables)}`,
      react: <EmailDocument doc={draft.content} values={values} footer={organization?.name} />,
    })
    if (result.error) return toActionState("ERROR", t("test-failed"))
  } catch (error) {
    return fromErrorToActionState(error)
  }
  return toActionState("SUCCESS", t("test-sent", { email: user.email }))
}
