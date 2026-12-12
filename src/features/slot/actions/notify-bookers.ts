import { sendBookerNotifyEmail } from "../emails/send-booker-notify-email"

export type BookerAddressData = {
  bookingId: string
  username: string
  email: string
}

type DateUpdate = {
  oldDate: Date
  newDate: Date
}

export type SlotStudioCancelAction = {
  reason: string
}

export type SlotMajorUpdate = {
  occurDateChange?: DateUpdate
  endDateChange?: DateUpdate
}

export type SlotLabel = {
  courseTitle: string
  occurDate: Date
  endDate: Date
}

export type notifyBookersArgs = {
  slotLabel: SlotLabel
  bookers: BookerAddressData[]
  majorUpdate?: SlotMajorUpdate
  studioCancelAction?: SlotStudioCancelAction
  // studio of the slot: its email texts are used
  organizationId?: string
}

export const notifyBookers = async (args: notifyBookersArgs) => {
  const { slotLabel, bookers, majorUpdate, studioCancelAction, organizationId } = args

  bookers.map(async (booker) => {
    // console.log(
    //   `in notifyBookers: booker.username=${booker.username}, booker.email=${booker.email}, slotLabel=${JSON.stringify(slotLabel)}, majorUpdate=${JSON.stringify(majorUpdate)}, studioCancelAction=${studioCancelAction}`,
    // )
    await sendBookerNotifyEmail({
      slotLabel,
      bookerAddressData: { bookingId: booker.bookingId, username: booker.username, email: booker.email },
      majorUpdate,
      studioCancelAction,
      organizationId,
    })
  })
}
