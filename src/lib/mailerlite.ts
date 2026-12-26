// MailerLite API (https://developers.mailerlite.com/docs/), used for the newsletter.
// Server only: the token must never reach the browser.
// Without MAILERLITE_API_TOKEN the newsletter features are switched off.

const BASE_URL = "https://connect.mailerlite.com/api"

export type MailerLiteStatus = "active" | "unsubscribed" | "unconfirmed" | "bounced" | "junk"

const token = () => process.env.MAILERLITE_API_TOKEN ?? ""
const groupId = () => process.env.MAILERLITE_GROUP_ID ?? ""

export const isMailerLiteConfigured = () => token().length > 0 && groupId().length > 0

const request = async (method: "GET" | "POST" | "PUT", path: string, body?: unknown) => {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  })
  return response
}

type Subscriber = { id: string; email: string; status: MailerLiteStatus }

// the subscriber with this email address, or null if MailerLite does not know it
export const getSubscriber = async (email: string): Promise<Subscriber | null> => {
  const response = await request("GET", `/subscribers/${encodeURIComponent(email)}`)
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`MailerLite GET subscriber: HTTP ${response.status}`)
  const { data } = (await response.json()) as { data: Subscriber }
  return data
}

const mailerLiteDate = (date: Date) => date.toISOString().slice(0, 19).replace("T", " ")

// Subscribes to the newsletter group. Creates the subscriber or updates an existing one
// (non-destructive: other groups and fields stay). Someone who unsubscribed earlier is
// subscribed again: only call this when the person has asked for it.
export const subscribeToNewsletter = async (email: string, name: string, optedInAt: Date) => {
  const response = await request("POST", "/subscribers", {
    email,
    fields: { name },
    groups: [groupId()],
    status: "active",
    resubscribe: true,
    opted_in_at: mailerLiteDate(optedInAt),
  })
  if (!response.ok) throw new Error(`MailerLite POST subscriber: HTTP ${response.status}`)
}

// Unsubscribes from all newsletters of the account (status unsubscribed, the subscriber stays).
export const unsubscribeFromNewsletter = async (email: string) => {
  const subscriber = await getSubscriber(email)
  if (!subscriber || subscriber.status === "unsubscribed") return
  const response = await request("PUT", `/subscribers/${subscriber.id}`, { status: "unsubscribed" })
  if (!response.ok) throw new Error(`MailerLite PUT subscriber: HTTP ${response.status}`)
}
