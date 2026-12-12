// Production domain comes from NEXT_PUBLIC_BASE_URL in .env, e.g. NEXT_PUBLIC_BASE_URL=https://book.ganeshyoga.de
// It is inlined at build time (also used in client components), so rebuild after changing it.
const BASE_URL_PLACEHOLDER = "https://your-provided-domain.com"

export const getBaseUrl = () => {
  if (process.env.NODE_ENV === "development") return "http://localhost:3000"

  return (process.env.NEXT_PUBLIC_BASE_URL || BASE_URL_PLACEHOLDER).replace(/\/+$/, "")
}
