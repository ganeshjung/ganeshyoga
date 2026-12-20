import { cookies } from "next/headers"

export const SESSION_COOKIE_NAME = "session"

// browsers keep a cookie at most about 400 days
const PERSISTENT_COOKIE_MAX_AGE_S = 60 * 60 * 24 * 365

// persistent ("Auf diesem Gerät eingeloggt bleiben"): the cookie lives long, the server ends
// the session after 30 days without activity. Else a browser-session cookie (deleted when the
// browser is closed); the server ends the session after 2 hours without activity anyway,
// as mobile browsers often keep session cookies.
export const setSessionCookie = async (sessionToken: string, persistent: boolean) => {
  const cookie = {
    name: SESSION_COOKIE_NAME,
    value: sessionToken,
    attributes: {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      ...(persistent ? { maxAge: PERSISTENT_COOKIE_MAX_AGE_S } : {}),
    },
  }
  ;(await cookies()).set(cookie.name, cookie.value, cookie.attributes)
}

export const deleteSessionCookie = async () => {
  const cookie = {
    name: SESSION_COOKIE_NAME,
    value: "",
    attributes: {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    },
  }
  ;(await cookies()).set(cookie.name, cookie.value, cookie.attributes)
}
