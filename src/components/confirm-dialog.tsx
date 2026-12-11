import { useTranslations } from "next-intl"
import { cloneElement, useActionState, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useActionFeedback } from "./form/hooks/use-action-feedback"
import { ActionState, EMPTY_ACTION_STATE } from "./form/utils/to-action-state"
import { Button } from "./ui/button"

type UseConfirmDialogArgs = {
  title?: string
  description?: string
  action: () => Promise<ActionState>
  trigger:
    | React.ReactElement<{ onClick: () => void }, string>
    | ((isPending: boolean) => React.ReactElement<{ onClick: () => void }, string>)
  // trigger: React.ReactElement | ((isPending: boolean) => React.ReactElement)
  onSuccess?: (actionState: ActionState) => void
  /** Focus the confirm button when the dialog opens, so Enter confirms instead of cancels. */
  confirmOnEnter?: boolean
}

const useConfirmDialog = ({
  title,
  description,
  action,
  trigger,
  onSuccess,
  confirmOnEnter = false,
}: UseConfirmDialogArgs) => {
  const t = useTranslations("useConfirmDialog")
  if (!title) title = t("title")
  if (!description) description = t("description")
  const [isOpen, setIsOpen] = useState(false)

  const [actionState, formAction, isPending] = useActionState(action, EMPTY_ACTION_STATE)

  // let dialogTrigger
  // if (typeof trigger === "function") {
  //   dialogTrigger = cloneElement(trigger(isPending))
  // } else {
  //   dialogTrigger = cloneElement(trigger, {
  //     onClick: () => setIsOpen((state) => !state),
  //   })
  // }
  // const dialogTrigger = cloneElement(typeof trigger === "function" ? trigger(isPending) : trigger, {
  //   onClick: () => setIsOpen((state) => !state),
  // })

  const dialogTrigger = cloneElement(typeof trigger === "function" ? trigger(isPending) : trigger, {
    onClick: () => setIsOpen((state) => !state),
  })

  const toastRef = useRef<string | number | null>(null)
  const confirmButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (isPending) {
      toastRef.current = toast.loading(t("MESSAGE-Deleting"))
    } else if (toastRef.current) {
      toast.dismiss(toastRef.current)
    }
    return () => {
      if (toastRef.current) {
        toast.dismiss(toastRef.current)
      }
    }
  }, [isPending, t])

  useActionFeedback(actionState, {
    onSuccess: ({ actionState }) => {
      if (actionState.message) {
        toast.success(actionState.message)
      }
      onSuccess?.(actionState)
    },
    onError: ({ actionState }) => {
      if (actionState.message) {
        toast.error(actionState.message)
      }
    },
  })

  const dialog = (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogContent
        onOpenAutoFocus={(event) => {
          if (!confirmOnEnter) return
          event.preventDefault()
          confirmButtonRef.current?.focus()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction asChild>
            <form action={formAction}>
              <Button ref={confirmButtonRef} type="submit">
                {t("confirm")}
              </Button>
            </form>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
  return [dialogTrigger, dialog]
}

export { useConfirmDialog }
