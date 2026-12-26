// The system emails a studio can edit under "Studio verwalten" > "E-Mails".
//
// Every email type declares
// - variables: placeholders the editor can insert ({username}, ...), filled in when sending
// - links:     URLs a button in the email can point to (the URL itself is never editable)
// - required:  variables/links that must stay in the text, otherwise the email is useless
//              (e.g. the verification code or the password reset button)

export const EMAIL_LOCALES = ["de", "en"] as const
export type EmailLocale = (typeof EMAIL_LOCALES)[number]

export const EMAIL_TYPES = [
  "email-verification",
  "welcome",
  "password-reset",
  "invitation",
  "slot-updated",
  "slot-times-changed",
  "slot-cancelled",
  "waitlist-promoted",
] as const
export type EmailType = (typeof EMAIL_TYPES)[number]

export type EmailDefinition = {
  variables: readonly string[]
  links: readonly string[]
  requiredVariables: readonly string[]
  requiredLinks: readonly string[]
  // values for preview and test emails
  sampleValues: Record<string, string>
}

const sampleLink = "https://book.ganeshyoga.de"

export const EMAIL_DEFINITIONS: Record<EmailType, EmailDefinition> = {
  "email-verification": {
    variables: ["username", "organization", "code"],
    links: ["verificationLink"],
    requiredVariables: ["code"],
    requiredLinks: [],
    sampleValues: { username: "Helmut", organization: "Ganeshyoga", code: "AB12CD34", verificationLink: sampleLink },
  },
  welcome: {
    variables: ["username", "email", "organization"],
    // the sign-in page, with the chosen slot (sign-up from a slot link, e.g. the goa snippet)
    links: ["signInLink"],
    requiredVariables: [],
    requiredLinks: [],
    sampleValues: {
      username: "Helmut",
      email: "helmut@example.com",
      organization: "Ganeshyoga",
      signInLink: sampleLink,
    },
  },
  "password-reset": {
    variables: ["username", "organization"],
    links: ["resetLink"],
    requiredVariables: [],
    requiredLinks: ["resetLink"],
    sampleValues: { username: "Helmut", organization: "Ganeshyoga", resetLink: sampleLink },
  },
  invitation: {
    variables: ["inviter", "organization"],
    links: ["invitationLink"],
    requiredVariables: [],
    requiredLinks: ["invitationLink"],
    sampleValues: { inviter: "Ganesh", organization: "Ganeshyoga", invitationLink: sampleLink },
  },
  "slot-updated": {
    variables: ["username", "organization", "courseTitle", "slotDate"],
    links: ["myBookingsLink"],
    requiredVariables: [],
    requiredLinks: [],
    sampleValues: {
      username: "Helmut",
      organization: "Ganeshyoga",
      courseTitle: "Hatha Yoga",
      slotDate: "Donnerstag, 5. August 2027, 10:00",
      myBookingsLink: sampleLink,
    },
  },
  "slot-times-changed": {
    variables: ["username", "organization", "courseTitle", "slotDate", "newSlotDate"],
    links: ["bookingLink", "myBookingsLink"],
    requiredVariables: [],
    requiredLinks: [],
    sampleValues: {
      username: "Helmut",
      organization: "Ganeshyoga",
      courseTitle: "Hatha Yoga",
      slotDate: "Donnerstag, 5. August 2027, 10:00",
      newSlotDate: "Freitag, 6. August 2027, 11:00",
      bookingLink: sampleLink,
      myBookingsLink: sampleLink,
    },
  },
  "slot-cancelled": {
    variables: ["username", "organization", "courseTitle", "slotDate", "cancelReason"],
    links: ["myBookingsLink"],
    requiredVariables: [],
    requiredLinks: [],
    sampleValues: {
      username: "Helmut",
      organization: "Ganeshyoga",
      courseTitle: "Hatha Yoga",
      slotDate: "Donnerstag, 5. August 2027, 10:00",
      cancelReason: "Die Lehrerin ist krank.",
      myBookingsLink: sampleLink,
    },
  },
  // a place became free and the participant moved up from the waitlist
  "waitlist-promoted": {
    variables: ["username", "organization", "courseTitle", "slotDate"],
    links: ["bookingLink", "myBookingsLink"],
    requiredVariables: [],
    requiredLinks: [],
    sampleValues: {
      username: "Helmut",
      organization: "Ganeshyoga",
      courseTitle: "Hatha Yoga",
      slotDate: "Donnerstag, 5. August 2027, 10:00",
      bookingLink: sampleLink,
      myBookingsLink: sampleLink,
    },
  },
}

export const isEmailType = (value: string): value is EmailType => (EMAIL_TYPES as readonly string[]).includes(value)

export const toEmailLocale = (value?: string | null): EmailLocale => (value === "en" ? "en" : "de")
