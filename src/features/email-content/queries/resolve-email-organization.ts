import { getActiveOrganization } from "@/features/organization/queries/get-active-organization"
import { getSingleOrganization } from "@/features/organization/queries/get-single-organization"
import { prisma } from "@/lib/prisma"

// The studio whose email texts are used: the given one, else the active studio of the
// signed-in user, else the only studio (single organization mode, e.g. at sign-up when the
// user does not belong to a studio yet).
export const resolveEmailOrganization = async (organizationId?: string) => {
  if (organizationId) {
    const organization = await prisma.organization.findUnique({ where: { id: organizationId } })
    if (organization) return organization
  }
  return (await getActiveOrganization()) ?? (await getSingleOrganization())
}
