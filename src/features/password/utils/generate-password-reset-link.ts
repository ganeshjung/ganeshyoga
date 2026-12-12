import { prisma } from "@/lib/prisma"
import { passwordResetPath } from "@/paths"
import { generateRandomToken, hashToken } from "@/utils/crypto"
import { getBaseUrl } from "@/utils/url"

const PASSWORD_RESET_TOKEN_LIFETIME_MS = 1000 * 60 * 60 * 2 // 2 hours

export const generatePasswordResetLink = async (userId: string, slotId?: string) => {
  await prisma.passwordResetToken.deleteMany({
    where: {
      userId,
    },
  })

  const tokenId = generateRandomToken()
  const tokenHash = hashToken(tokenId)
  await prisma.passwordResetToken.create({
    data: {
      tokenHash,
      userId,
      expiresAt: new Date(Date.now() + PASSWORD_RESET_TOKEN_LIFETIME_MS),
    },
  })
  const pageUrl = getBaseUrl() + passwordResetPath()
  // slotId: after the reset the user signs in and lands on that slot
  const passwordResetLink = pageUrl + `/${tokenId}` + (slotId ? `?slotId=${slotId}` : "")

  return passwordResetLink
}
