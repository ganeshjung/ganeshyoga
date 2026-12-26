// Default subject and content of every system email, built from the translations in
// src/messages/<locale>.json. Used as long as a studio has not saved its own version,
// and for "reset to default" in the editor.
import deMessages from "@/messages/de.json"
import enMessages from "@/messages/en.json"
import { EmailLocale, EmailType } from "./definitions"
import { EMAIL_TEXT_COLORS, EmailBlock, EmailDoc, EmailInline, EmailMark, TextAlign } from "./document"

type Messages = typeof deMessages
const MESSAGES: Record<EmailLocale, Messages> = { de: deMessages, en: enMessages as unknown as Messages }

const RED = EMAIL_TEXT_COLORS[4]

// "Hello <b>{organization}</b>" -> text and variable nodes, <b> becomes bold, <br> a line break
export const richText = (raw: string): EmailInline[] => {
  const result: EmailInline[] = []
  let bold = false
  for (const token of raw.split(/(<b>|<\/b>|<br>|\{[a-zA-Z][a-zA-Z0-9]*\})/)) {
    if (token === "<br>") result.push({ type: "hardBreak" })
    else if (token === "<b>") bold = true
    else if (token === "</b>") bold = false
    else if (token.length === 0) continue
    else {
      const marks: EmailMark[] | undefined = bold ? [{ type: "bold" }] : undefined
      const variable = token.match(/^\{([a-zA-Z][a-zA-Z0-9]*)\}$/)
      if (variable) result.push({ type: "variable", attrs: { name: variable[1] }, ...(marks ? { marks } : {}) })
      else result.push({ type: "text", text: token, ...(marks ? { marks } : {}) })
    }
  }
  return result
}

const p = (raw: string, textAlign?: TextAlign): EmailBlock => ({
  type: "paragraph",
  ...(textAlign ? { attrs: { textAlign } } : {}),
  content: richText(raw),
})
const h = (level: 1 | 2 | 3, raw: string, color?: string): EmailBlock => ({
  type: "heading",
  attrs: { level },
  content: richText(raw).map((inline) =>
    color && inline.type !== "hardBreak"
      ? { ...inline, marks: [...(inline.marks ?? []), { type: "textStyle", attrs: { color } }] }
      : inline,
  ),
})
const button = (link: string, label: string): EmailBlock => ({ type: "emailButton", attrs: { link, label } })
const box = (name: string): EmailBlock => ({ type: "variableBlock", attrs: { name } })
const doc = (...content: EmailBlock[]): EmailDoc => ({ type: "doc", content })

export type EmailContentValue = { subject: string; content: EmailDoc }

export const getDefaultEmailContent = (type: EmailType, locale: EmailLocale): EmailContentValue => {
  const m = MESSAGES[locale]
  const notify = m.EmailBookerNotifyText
  const slotHead = [
    h(2, notify["welcome-text"]),
    p(notify["you-get-this-email-because-there-was"]),
    p("<b>{courseTitle}</b><br>{slotDate}"),
  ]

  switch (type) {
    case "email-verification": {
      const t = m.EmailVerificationText
      return {
        subject: m.sendEmailVerification.subject,
        content: doc(p(`${t.greeting} {username},`, "center"), p(t["code-text"], "center"), box("code")),
      }
    }
    case "welcome": {
      const t = m.EmailWelcomeText
      return {
        subject: t.subject,
        content: doc(
          h(2, `${t["welcome-text"]}!`),
          p(t["you-have-successfully-verified"]),
          p(t["book-text"]),
          button("signInLink", t["book-now"]),
          p(t["my-bookings-text"]),
          h(3, t["we-hope-to-see-you"]),
        ),
      }
    }
    case "password-reset": {
      const t = m.EmailPasswordResetText
      return {
        subject: t.subject,
        content: doc(
          p(`${t.greeting} {username},`, "center"),
          p(t["you-have-requested-to-reset"], "center"),
          button("resetLink", t["reset-password"]),
        ),
      }
    }
    case "invitation": {
      const t = m.EmailInvitationText
      return {
        subject: t.subject,
        content: doc(p(t.text, "center"), button("invitationLink", t["accept-invitation"])),
      }
    }
    case "slot-updated":
      return {
        subject: m.sendBookerNotifyEmail["slot-update-information-from-ganeshyoga-booking-system"],
        content: doc(
          ...slotHead,
          p(notify["all-information-on-your-actual-bookings"]),
          button("myBookingsLink", notify["go-to-my-bookings"]),
        ),
      }
    case "slot-times-changed":
      return {
        subject: m.sendBookerNotifyEmail["slot-update-information-from-ganeshyoga-booking-system"],
        content: doc(
          ...slotHead,
          h(3, notify["attention-times-have-changed"], RED),
          p(notify["new-date"]),
          p(notify["all-information-on-slot"]),
          button("bookingLink", notify["go-to-my-bookings"]),
        ),
      }
    case "slot-cancelled":
      return {
        subject: m.sendBookerNotifyEmail["slot-update-information-from-ganeshyoga-booking-system"],
        content: doc(
          ...slotHead,
          h(3, notify["attention-slot-was-cancelled"], RED),
          p(notify["we-regret-that-we-had-to-cancel-this-slot-from-studio-side"]),
          box("cancelReason"),
          p(notify["all-information-on-your-actual-bookings"]),
          button("myBookingsLink", notify["go-to-my-bookings"]),
        ),
      }
    case "waitlist-promoted": {
      const t = m.EmailWaitlistPromotedText
      return {
        subject: t.subject,
        content: doc(
          h(2, t["greeting"]),
          p(t["a-place-became-free"]),
          p("<b>{courseTitle}</b><br>{slotDate}"),
          p(t["if-you-cannot-come"]),
          button("bookingLink", t["go-to-booking"]),
          h(3, t["we-look-forward"]),
        ),
      }
    }
  }
}
