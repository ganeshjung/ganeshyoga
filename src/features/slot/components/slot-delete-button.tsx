"use client"

import { LucideTrash } from "lucide-react"
import { useConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import { deleteSlot } from "../actions/delete-slot"

type SlotDeleteButtonProps = {
  id: string
  onDeleteSlot?: (id: string) => void
}

const SlotDeleteButton = ({ id, onDeleteSlot }: SlotDeleteButtonProps) => {
  const [deleteButton, deleteDialog] = useConfirmDialog({
    action: deleteSlot.bind(null, id),
    trigger: (
      <Button variant="outline" size="icon">
        <LucideTrash className="w-4 h-4" color="#ff2600" />
      </Button>
    ),
    onSuccess: () => onDeleteSlot?.(id),
    confirmOnEnter: true,
  })
  return (
    <>
      {deleteDialog}
      {deleteButton}
    </>
  )
}

export { SlotDeleteButton }
