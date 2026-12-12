import { prisma } from "@/lib/prisma"
import { EmailContentValue, getDefaultEmailContent } from "../defaults"
import { EmailLocale, EmailType } from "../definitions"
import { sanitizeEmailDoc } from "../document"

export type StoredEmailContent = EmailContentValue & { customized: boolean; updatedAt?: Date }

// the studio's own version of a system email, or the default text
export const getEmailContent = async (
  organizationId: string | undefined,
  type: EmailType,
  locale: EmailLocale,
): Promise<StoredEmailContent> => {
  if (organizationId) {
    const row = await prisma.emailContent.findUnique({
      where: { organizationId_kind_key_locale: { organizationId, kind: "SYSTEM", key: type, locale } },
    })
    if (row) {
      try {
        return {
          subject: row.subject,
          content: sanitizeEmailDoc(row.content),
          customized: true,
          updatedAt: row.updatedAt,
        }
      } catch (error) {
        // a broken row must never block sending: fall back to the default text
        console.error(`EmailContent ${row.id} is invalid, using the default text`, error)
      }
    }
  }
  return { ...getDefaultEmailContent(type, locale), customized: false }
}

// which system emails a studio has customized, per type and locale
export const getCustomizedEmailContents = async (organizationId: string) => {
  const rows = await prisma.emailContent.findMany({
    where: { organizationId, kind: "SYSTEM" },
    select: { key: true, locale: true, updatedAt: true },
  })
  return rows
}
