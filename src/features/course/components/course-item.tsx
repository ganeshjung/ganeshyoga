"use client"

import clsx from "clsx"
import { LucidePencil } from "lucide-react"
import { useTranslations } from "next-intl"
import { MarkdownViewer } from "@/components/markdown-editor/components/markdown-viewer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
// import { COURSE_ICONS } from "@/features/course/constants"
import { Link } from "@/i18n/navigation"
import { courseEditPath, coursePlanPath, slotsGenerateWeeklyPath } from "@/paths"
import { COURSE_ICONS, COURSE_STATUS_LABELS } from "../constants"
import { CourseWithMetadata } from "../types"
import { CourseDeleteButton } from "./course-delete-button"

type CourseItemProps = {
  course: CourseWithMetadata
  isDetail?: boolean
  isWide?: boolean
  attachments?: React.ReactNode
  referencedCourses?: React.ReactNode
  referencingCourses?: React.ReactNode
  slots?: React.ReactNode
}

const CourseItem = ({
  course,
  isDetail,
  isWide = false,
  attachments,
  referencedCourses,
  referencingCourses,
  slots,
}: CourseItemProps) => {
  const t = useTranslations("CourseItem")

  const editButton = course.permissions.canUpdateCourse ? (
    <Button variant="outline" size="icon" asChild>
      <Link prefetch href={courseEditPath(course.id)}>
        <LucidePencil />
      </Link>
    </Button>
  ) : null

  const slotGenerateButtonLarge = course.permissions.canUpdateCourse ? (
    <Button className="" variant="default" asChild>
      <Link prefetch href={slotsGenerateWeeklyPath(course.id)}>
        {t("go-to-slot-generator")}
      </Link>
    </Button>
  ) : null

  const card = (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex gap-2">
          <span>{COURSE_ICONS[course.status]}</span>
          <span className="text-lg font-semibold">{course.title}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!isDetail ? (
          <div>
            <span className="whitespace-break-spaces line-clamp-3">{course.content}</span>
            {course.status === "ARCHIVED" ? (
              <Badge className="mt-4" variant="destructive">
                {t(COURSE_STATUS_LABELS.ARCHIVED)}
              </Badge>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4 md:text-sm">
            <div>
              <Label>{t("title")}</Label>
              <div className="text-muted-foreground">{course.title}</div>
            </div>
            <div>
              <Label>{t("content")}</Label>
              <div className="text-muted-foreground">{course.content}</div>
            </div>
            <div className="flex flex-col gap-2">
              <Label>{t("description")}</Label>
              {!course.description || course.description === "" ? null : (
                <MarkdownViewer content={course.description} className="whitespace-break-spaces MarkdownPreview" />
              )}
            </div>
            {course.status === "ARCHIVED" ? null : slotGenerateButtonLarge}
          </div>
        )}
      </CardContent>
    </Card>
  )

  const cardAsLink = course.permissions.canReadCourse ? (
    isDetail ? (
      card
    ) : (
      <Link prefetch href={coursePlanPath(course.id)}>
        {card}
      </Link>
    )
  ) : null

  const deleteButton = course.permissions.canUpdateCourse ? <CourseDeleteButton courseId={course.id} /> : null

  return (
    <div
      className={clsx("w-full flex flex-col gap-y-2 justify-center", {
        "max-w-145": isWide,
        "max-w-105": !isWide,
      })}
    >
      {isDetail ? (
        <div className="flex flex-w gap-x-2">
          {cardAsLink}
          <div className="flex flex-col gap-y-1">
            <>
              {editButton}
              {deleteButton}
            </>
          </div>
        </div>
      ) : (
        cardAsLink
      )}

      {attachments}
      {referencedCourses}
      {referencingCourses}
      {slots}
    </div>
  )
}

export { CourseItem }
