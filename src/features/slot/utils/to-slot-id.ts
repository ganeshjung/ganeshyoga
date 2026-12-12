// A slotId travels through URLs, hidden form fields and email links (sign-in, sign-up,
// email verification, password reset). Only accept the shape of a cuid, anything else
// becomes "" (no slot), so it can never inject foreign paths or parameters.
const SLOT_ID_PATTERN = /^[a-z0-9]{1,64}$/i

export const toSlotId = (value?: string | null): string => (value && SLOT_ID_PATTERN.test(value) ? value : "")
