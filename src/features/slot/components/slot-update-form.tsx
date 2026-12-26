"use client"

import { format } from "date-fns/format"
import { useLocale, useTranslations } from "next-intl"
import { useActionState, useRef, useState } from "react"
// DateTime components
import * as React from "react"
import { ImperativeHandleFromDatePicker } from "@/components/date-picker"
import { FieldError } from "@/components/form/field-error"
import { Form } from "@/components/form/form"
import { SubmitButton } from "@/components/form/submit-button"
import { ActionState, EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state"
import { QuantityStepper } from "@/components/quantity-input/quantity-stepper"
import { SelectInput, SelectItem } from "@/components/select-input"
import { Checkbox } from "@/components/ui/checkbox"
import { DateTimePicker, TimePicker } from "@/components/ui/date-time-picker"
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Label } from "@/components/ui/label"
import { LabelMandatory } from "@/components/ui/label-mandatory"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { InstructorDTO } from "@/features/instructor/queries/get-instructors"
import { instructorsToSelectItems } from "@/features/instructor/utils/instructors-to-select-items"
import { LocationDTO } from "@/features/location/queries/get-locations"
import { locationsToSelectItems } from "@/features/location/utils/locations-to-select-items"
import { getLocaleObjByLocaleStr } from "@/lib/date-fns"
import { addMinutesToOccurDate, dateDifferenceInMinutes } from "@/utils/date-time-helpers"
import { updateSlot } from "../actions/update-slot"
import { SLOT_LENGTH_IN_MINUTES_DEFAULT, SLOT_TOTAL_CAPACITY_DEFAULT } from "../constants"
import { SlotWithMetadata } from "../types"

type SlotUpdateFormProps = {
  slot: SlotWithMetadata
  instructors: InstructorDTO[]
  locations: LocationDTO[]
  onUpdateSlot?: (slot: SlotWithMetadata | undefined) => void
}
const SlotUpdateForm = ({ slot, instructors, locations, onUpdateSlot }: SlotUpdateFormProps) => {
  const t = useTranslations("SlotUpdateForm")
  const localeStr = useLocale()
  const locale = getLocaleObjByLocaleStr(localeStr)
  const localeObj = getLocaleObjByLocaleStr(localeStr)

  const [actionState, action] = useActionState(updateSlot.bind(null, slot.id), EMPTY_ACTION_STATE)

  const datePickerImperativeHandleRef = useRef<ImperativeHandleFromDatePicker>(null)

  const handleSuccess = (actionState: ActionState) => {
    onUpdateSlot?.(actionState.data as SlotWithMetadata)
    datePickerImperativeHandleRef.current?.reset()
  }

  const instructorSelectItemEmpty: SelectItem[] = [{ label: "-----", value: "null" }]
  const instructorSelectItems = instructorSelectItemEmpty.concat(instructorsToSelectItems(instructors))
  const [instructor, setInstructor] = useState(
    (actionState.payload?.get("instructorId") as string) ??
      (slot?.instructorId ? slot.instructorId : instructorSelectItemEmpty[0].value),
  )

  const locationSelectItemEmpty: SelectItem[] = [{ label: "-----", value: "null" }]
  const locationSelectItems = locationSelectItemEmpty.concat(locationsToSelectItems(locations))
  const [location, setLocation] = useState(
    (actionState.payload?.get("locationId") as string) ??
      (slot?.locationId ? slot.locationId : locationSelectItemEmpty[0].value),
  )

  const defaultValue = (actionState.payload?.get("occurDate") as string) ?? slot?.occurDate
  const [date, setDate] = useState<Date>(defaultValue ? new Date(defaultValue) : new Date())
  const [startTime, setStartTime] = useState<Date>(defaultValue ? new Date(defaultValue) : new Date())

  const handleDateChange = (date: Date | undefined) => {
    if (date) {
      const oldDate = new Date(date)
      setDate(date)
      // setStartTime(date)

      const newEndDate = addMinutesToOccurDate({ occurDate: oldDate, startTime: startTime, minutes: lengthInMinutes })
      setEndDate(newEndDate)
      setEndTime(newEndDate)
    }
  }
  const handleStartTimeChange = (date: Date | undefined) => {
    if (date) {
      const oldDate = new Date(date)
      setStartTime(date)
      // setDate(date)
      const newEndDate = addMinutesToOccurDate({ occurDate: date, startTime: oldDate, minutes: lengthInMinutes })
      setEndDate(newEndDate)
      setEndTime(newEndDate)
    }
  }

  const defaultLengthInMinutes =
    (actionState.payload?.get("lengthInMinutes") as string) ??
    (slot?.lengthInMinutes ? slot?.lengthInMinutes : SLOT_LENGTH_IN_MINUTES_DEFAULT)

  const [lengthInMinutes, setLengthInMinutes] = useState<number>(parseInt(defaultLengthInMinutes))

  const handleSetLengthInMinutesChange = (minutes: number | undefined) => {
    if (minutes) {
      setLengthInMinutes(minutes)

      const newEndDate = addMinutesToOccurDate({ occurDate: date, startTime: startTime, minutes: minutes })
      setEndDate(newEndDate)
      setEndTime(newEndDate)
    }
  }

  const endDateDefaultValue = (actionState.payload?.get("endDate") as string) ?? slot?.endDate ?? new Date()

  const endDateDefaultValueDate = new Date(endDateDefaultValue)
  endDateDefaultValueDate.setMinutes(endDateDefaultValueDate.getMinutes())

  const [endDate, setEndDate] = useState<Date>(endDateDefaultValueDate)
  const [endTime, setEndTime] = useState<Date>(endDateDefaultValueDate)

  const handleEndDateChange = (endDate: Date | undefined) => {
    if (endDate) {
      setEndDate(endDate)
      // setEndTime(endTime)
      const minutes = dateDifferenceInMinutes({
        occurDate: date,
        startTime: startTime,
        endDate: endDate,
        endTime: endTime,
      })

      setLengthInMinutes(minutes)
    }
  }

  const handleEndTimeChange = (endTime: Date | undefined) => {
    if (endTime) {
      // setEndDate(endDate)
      setEndTime(endTime)
      const minutes = dateDifferenceInMinutes({
        occurDate: date,
        startTime: startTime,
        endDate: endDate,
        endTime: endTime,
      })

      setLengthInMinutes(minutes)
    }
  }

  const [reservations, setReservations] = useState<number | undefined>(slot?.reservations ?? 0)
  const [totalCapacity, setTotalCapacity] = useState<number | undefined>(
    slot ? (slot.totalCapacity ? slot.totalCapacity : SLOT_TOTAL_CAPACITY_DEFAULT) : SLOT_TOTAL_CAPACITY_DEFAULT,
  )

  return (
    <Form action={action} actionState={actionState} onSuccess={handleSuccess}>
      <div className="font-semibold md:text-sm">
        <div className="flex">
          <span className="">{slot.course.title}</span>
        </div>

        <div className="flex justify-between">
          {format(slot.occurDate ? slot.occurDate : "", "EEEE', 'PPp", { locale })}
        </div>
        <Separator className="mt-2" />
      </div>
      <div className="flex gap-x-2 mb-1 md:text-sm">
        <div className="grid grid-cols-2 gap-4">
          {/* occurDate */}
          <div className="space-y-2">
            <LabelMandatory htmlFor="occurDate">{t("occur-date")}</LabelMandatory>
            <DateTimePicker
              id="occurDate"
              name="occurDate"
              locale={localeObj}
              placeholder={(actionState.payload?.get("occurDate") as string) ?? slot?.occurDate}
              displayFormat={{ hour24: "PP", hour12: "PP" }}
              granularity="day"
              value={date}
              onChange={handleDateChange}
            />
            <FieldError actionState={actionState} name="occurDate" />
          </div>
          {/* startTime */}
          <div>
            <LabelMandatory htmlFor="startTime">{t("start-time")}</LabelMandatory>
            <TimePicker
              id="startTime"
              name="startTime"
              granularity="minute"
              date={startTime}
              onChange={handleStartTimeChange}
            />
            <FieldError actionState={actionState} name="startTime" />
          </div>
          {/* endDate */}
          <div className="space-y-2">
            <LabelMandatory htmlFor="endDate">{t("end-date")}</LabelMandatory>
            <DateTimePicker
              id="endDate"
              name="endDate"
              locale={localeObj}
              placeholder={(actionState.payload?.get("endDate") as string) ?? slot?.endDate}
              displayFormat={{ hour24: "PP", hour12: "PP" }}
              granularity="day"
              value={endDate}
              onChange={handleEndDateChange}
            />
            <FieldError actionState={actionState} name="endDate" />
          </div>
          {/* endTime */}
          <div>
            <LabelMandatory htmlFor="endTime">{t("end-time")}</LabelMandatory>
            <TimePicker
              id="endTime"
              name="endTime"
              granularity="minute"
              date={endTime}
              onChange={handleEndTimeChange}
            />
            <FieldError actionState={actionState} name="endTime" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-1 ">
            {/* lengthInMinutes */}

            <div>
              <LabelMandatory>{t("length-in-minutes")}</LabelMandatory>
            </div>
            <QuantityStepper
              className="rounded-md"
              size="sm"
              id="lengthInMinutes"
              name="lengthInMinutes"
              max={365 * 2 * 24 * 60}
              step={15}
              value={lengthInMinutes}
              onValueChange={handleSetLengthInMinutesChange}
            />
            <FieldError actionState={actionState} name="lengthInMinutes" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="col-span-1">
            {/* totalCapacity */}
            <div className="w-23">
              <LabelMandatory>{t("total-capacity")}</LabelMandatory>
            </div>
            <QuantityStepper
              className="rounded-md w-23"
              size="sm"
              id="totalCapacity"
              name="totalCapacity"
              max={200}
              step={1}
              value={totalCapacity}
              onValueChange={setTotalCapacity}
            />
            <FieldError actionState={actionState} name="totalCapacity" />
          </div>
          <div className="col-span-1">
            {/* reservations: places booked outside the booking system */}
            <div>
              <Label htmlFor="reservations">{t("reservations")}</Label>
            </div>
            <QuantityStepper
              className="rounded-md w-23"
              size="sm"
              id="reservations"
              name="reservations"
              min={0}
              max={200}
              step={1}
              value={reservations}
              onValueChange={setReservations}
            />
            <FieldError actionState={actionState} name="reservations" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 mt-2">
        {/* instructor */}
        <Label htmlFor="instructor">{t("instructor")}</Label>
        <SelectInput
          id="instructor"
          name="instructor"
          value={instructor}
          onValueChange={setInstructor}
          items={instructorSelectItems}
        />
        <FieldError actionState={actionState} name="instructor" />

        {/* location */}
        <Label htmlFor="location">{t("location")}</Label>
        <SelectInput
          id="location"
          name="location"
          value={location}
          onValueChange={setLocation}
          items={locationSelectItems}
        />
        <FieldError actionState={actionState} name="location" />

        {/* content */}
        <Label htmlFor="content">{t("content")}</Label>
        <Textarea
          className="md:text-sm"
          name="content"
          placeholder={t("placeholder-content")}
          rows={2}
          // onChange={handleContent}
          // value={content}
          defaultValue={(actionState.payload?.get("content") as string) ?? (slot ? slot.content : "")}
        />
        <FieldError actionState={actionState} name="content" />
      </div>

      <div className="gap-2 space-y-2">
        <FieldGroup>
          <FieldLabel>
            <Field className="bg-background01 rounded-md" orientation="horizontal">
              <Checkbox name="messageToBookers" id="messageToBookers" />
              <FieldContent className="col-span-4">
                <FieldTitle>{t("message-to-bookers")}</FieldTitle>
                <FieldDescription>{t("message-to-bookers-text")}</FieldDescription>
              </FieldContent>
            </Field>
          </FieldLabel>
        </FieldGroup>

        <div className="gap-2">
          <FieldError actionState={actionState} name="messageToBookers" />
        </div>
      </div>

      <SubmitButton label={t("update")} />
    </Form>
  )
}

export { SlotUpdateForm }
