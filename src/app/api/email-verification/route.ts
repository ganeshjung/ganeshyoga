import { redirect } from "next/navigation"
import { type NextRequest } from "next/server"
import { emailVerificationRequest } from "@/features/auth/actions/email-verification-request"
import { toSlotId } from "@/features/slot/utils/to-slot-id"
import { emailVerificationPath, homePath, slotBookPath } from "@/paths"
import { getBaseUrl } from "@/utils/url"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const id = searchParams.get("id")
  const email = searchParams.get("email")
  const code = searchParams.get("code")
  // set when the user came from a slot (e.g. the goa snippet): continue with that slot
  const slotId = toSlotId(searchParams.get("slotId"))

  if (!id || !email || !code) {
    redirect(getBaseUrl() + emailVerificationPath(slotId))
  }
  const verified = await emailVerificationRequest(id, email, code)

  if (!verified) {
    redirect(getBaseUrl() + emailVerificationPath(slotId))
  }
  redirect(getBaseUrl() + (slotId ? slotBookPath(slotId) : homePath()))
}
