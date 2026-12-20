import { hashToken } from "@/utils/crypto"
import { prisma } from "./prisma"

// a session expires after this time without activity:
// 30 days with "Auf diesem Gerät eingeloggt bleiben" (persistent), else 2 hours
const PERSISTENT_SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30 // 30 days
const SHORT_SESSION_DURATION_MS = 1000 * 60 * 60 * 2 // 2 hours

const sessionDuration = (persistent: boolean) =>
  persistent ? PERSISTENT_SESSION_DURATION_MS : SHORT_SESSION_DURATION_MS

export const createSession = async (sessionToken: string, userId: string, persistent: boolean) => {
  const sessionId = hashToken(sessionToken)

  const session = {
    id: sessionId,
    userId,
    persistent,
    expiresAt: new Date(Date.now() + sessionDuration(persistent)),
  }

  await prisma.session.create({
    data: session,
  })

  return session
}

export const validateSession = async (sessionToken: string) => {
  const sessionId = hashToken(sessionToken)

  const result = await prisma.session.findUnique({
    where: {
      id: sessionId,
    },
    include: {
      user: true,
    },
  })

  // if there is no session, return null
  if (!result) {
    return { session: null, user: null }
  }

  const { user, ...session } = result

  // if the session is expired, delete it
  if (Date.now() >= session.expiresAt.getTime()) {
    await prisma.session.delete({
      where: {
        id: sessionId,
      },
    })
    return { session: null, user: null }
  }

  // on activity, once less than half of the duration is left, extend the session
  // (not on every request, to save database writes)
  const duration = sessionDuration(session.persistent)
  if (Date.now() >= session.expiresAt.getTime() - duration / 2) {
    session.expiresAt = new Date(Date.now() + duration)

    await prisma.session.update({
      where: {
        id: sessionId,
      },
      data: {
        expiresAt: session.expiresAt,
      },
    })
  }
  return { session, user }
}

export const invalidateSession = async (sessionId: string) => {
  await prisma.session.delete({
    where: {
      id: sessionId,
    },
  })
}
