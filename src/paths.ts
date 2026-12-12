export const homePath = () => "/"

export const signUpPath = (slotId?: string) => (slotId && slotId.length > 0 ? `/sign-up?slotId=${slotId}` : "/sign-up")

export const signInPath = (slotId?: string) => (slotId && slotId.length > 0 ? `/sign-in?slotId=${slotId}` : "/sign-in")

export const emailVerificationPath = (slotId?: string) =>
  slotId && slotId.length > 0 ? `/email-verification?slotId=${slotId}` : "/email-verification"
// link in the verification email, handled by src/app/api/email-verification/route.ts
export const emailVerificationLinkPath = (userId: string, email: string, code: string, slotId?: string) => {
  const params = new URLSearchParams({ id: userId, email, code })
  if (slotId && slotId.length > 0) params.set("slotId", slotId)
  return `/api/email-verification?${params.toString()}`
}
export const emailInvitationPath = () => "/email-invitation"

export const passwordForgotPath = (slotId?: string) =>
  slotId && slotId.length > 0 ? `/password-forgot?slotId=${slotId}` : "/password-forgot"
export const passwordResetPath = () => "/password-reset"

export const accountProfilePath = () => "/account/profile"
export const accountProfileEditPath = () => "/account/profile/edit"
export const accountPasswordPath = () => "/account/password"

export const onboardingPath = () => "/onboarding"
export const organizationsPath = () => "/organization"
export const organizationCreatePath = () => "/organization/create"
export const organizationEditPath = (organizationId: string) => `/organization/${organizationId}/edit`

export const membershipsPath = (organizationId: string) => `/organization/${organizationId}/memberships`
export const invitationsPath = (organizationId: string) => `/organization/${organizationId}/invitations`
export const credentialsPath = (organizationId: string) => `/organization/${organizationId}/credentials`
export const instructorEditPath = (organizationId: string, instructorId: string) =>
  `/organization/${organizationId}/instructors/${instructorId}/edit`
export const instructorsPath = (organizationId: string) => `/organization/${organizationId}/instructors`
export const locationEditPath = (organizationId: string, locationId: string) =>
  `/organization/${organizationId}/locations/${locationId}/edit`
export const locationsPath = (organizationId: string) => `/organization/${organizationId}/locations`
export const emailContentsPath = (organizationId: string) => `/organization/${organizationId}/emails`
export const emailContentEditPath = (organizationId: string, type: string, locale?: string) =>
  `/organization/${organizationId}/emails/${type}` + (locale ? `?locale=${locale}` : "")

export const selectActiveOrganizationPath = (slotId?: string) =>
  slotId && slotId.length > 0
    ? `/onboarding/select-active-organization?slotId=${slotId}`
    : "/onboarding/select-active-organization"

export const courseInfoPath = (courseId: string) => `/courses-info/${courseId}` // open area
export const planCoursesPath = () => "/plan-courses"
export const coursePlanPath = (courseId: string) => `/plan-courses/${courseId}`
export const courseEditPath = (courseId: string) => `/plan-courses/${courseId}/edit`
export const slotsPath = () => "/slots" // product offering start page, closed area
export const slotsEventsPath = () => "/slots?events=true"
export const slotsGeneratePath = (courseId: string) => `/plan-courses/${courseId}/generate-slots`
export const slotsGenerateDailyPath = (courseId: string) => `/plan-courses/${courseId}/generate-slots/daily`
export const slotsGenerateExamplePath = (courseId: string) => `/plan-courses/${courseId}/generate-slots/example`
export const slotsGenerateWeeklyPath = (courseId: string) => `/plan-courses/${courseId}/generate-slots/weekly`
export const slotsGenerateSinglePath = (courseId: string) => `/plan-courses/${courseId}/generate-slots/single`
export const slotEditPath = (courseId: string, slotId: string) => `/plan-courses/${courseId}/${slotId}/edit`
export const slotBookPath = (slotId: string) => `/book-slot/${slotId}`

export const updateSchedulePath = () => `/update-schedule`
export const slotUpdatePath = (slotId: string) => `/update-schedule/${slotId}/update`
export const slotDeleteAndCancelPath = (slotId: string) => `/update-schedule/${slotId}/delete`

export const mybookingsPath = () => `/mybookings`
export const mybookingCancelPath = (bookingId: string) => `/mybookings/${bookingId}/cancel`
export const mybookingPath = (bookingId: string) => `/mybookings/${bookingId}`
export const bookingDetailPath = (bookingId: string) => `/mybookings/${bookingId}/update`

export const welcomeAfterRegistrationPath = (slotId?: string) =>
  slotId && slotId.length > 0
    ? `/onboarding/welcome-after-registration?slotId=${slotId}`
    : `/onboarding/welcome-after-registration`

export const attachmentDownloadPath = (attachmentId: string) => `/api/aws/s3/attachments/${attachmentId}`
