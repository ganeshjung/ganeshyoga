"use client"

import TextAlign from "@tiptap/extension-text-align"
import { Color, TextStyle } from "@tiptap/extension-text-style"
import { NodeSelection, Selection } from "@tiptap/pm/state"
import { EditorContent, JSONContent, useEditor, useEditorState } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import {
  LucideAlignCenter,
  LucideAlignLeft,
  LucideAlignRight,
  LucideBold,
  LucideEye,
  LucideHeading1,
  LucideHeading2,
  LucideHeading3,
  LucideItalic,
  LucideLink,
  LucideList,
  LucideListOrdered,
  LucideMinus,
  LucidePilcrow,
  LucideRedo,
  LucideRotateCcw,
  LucideSend,
  LucideStrikethrough,
  LucideUnderline,
  LucideUndo,
  LucideUnlink,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { ReactNode, useActionState, useMemo, useState, useTransition } from "react"
import { toast } from "sonner"
import { FieldError } from "@/components/form/field-error"
import { Form } from "@/components/form/form"
import { SubmitButton } from "@/components/form/submit-button"
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  previewEmailContent,
  resetEmailContent,
  saveEmailContent,
  sendTestEmailContent,
} from "../actions/email-content-actions"
import { EmailDefinition, EmailType } from "../definitions"
import { collectUsage, EMAIL_TEXT_COLORS, EmailDoc, isSafeHref, sanitizeEmailDoc } from "../document"
import { EmailButton, Variable, VariableBlock } from "./editor-extensions"

type EmailContentEditorProps = {
  organizationId: string
  type: EmailType
  locale: string
  definition: EmailDefinition
  // translated names of the variables and links
  labels: Record<string, string>
  subject: string
  content: EmailDoc
  customized: boolean
}

type ToolbarButtonProps = {
  title: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}

const ToolbarButton = ({ title, active, disabled, onClick, children }: ToolbarButtonProps) => (
  <Button
    type="button"
    size="icon-sm"
    variant={active ? "secondary" : "ghost"}
    title={title}
    aria-label={title}
    aria-pressed={active}
    disabled={disabled}
    onMouseDown={(event) => event.preventDefault()}
    onClick={onClick}
  >
    {children}
  </Button>
)

const Divider = () => <span className="mx-1 h-6 w-px bg-border" />

const EmailContentEditor = ({
  organizationId,
  type,
  locale,
  definition,
  labels,
  subject: initialSubject,
  content,
  customized,
}: EmailContentEditorProps) => {
  const t = useTranslations("EmailContentEditor")
  const router = useRouter()
  const [actionState, action] = useActionState(
    saveEmailContent.bind(null, organizationId, type, locale),
    EMPTY_ACTION_STATE,
  )
  const [subject, setSubject] = useState(initialSubject)
  const [preview, setPreview] = useState<{ subject?: string; html?: string } | null>(null)
  const [pending, startTransition] = useTransition()

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        blockquote: false,
        code: false,
        codeBlock: false,
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, autolink: true, isAllowedUri: (url) => isSafeHref(url) },
      }),
      TextStyle,
      Color,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Variable.configure({ labels }),
      VariableBlock.configure({ labels }),
      EmailButton.configure({ labels }),
    ],
    content: content as JSONContent,
    editorProps: { attributes: { class: "email-editor-content", "aria-label": t("content") } },
  })

  const state = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor
        ? {
            bold: editor.isActive("bold"),
            italic: editor.isActive("italic"),
            underline: editor.isActive("underline"),
            strike: editor.isActive("strike"),
            paragraph: editor.isActive("paragraph"),
            h1: editor.isActive("heading", { level: 1 }),
            h2: editor.isActive("heading", { level: 2 }),
            h3: editor.isActive("heading", { level: 3 }),
            bulletList: editor.isActive("bulletList"),
            orderedList: editor.isActive("orderedList"),
            left: editor.isActive({ textAlign: "left" }),
            center: editor.isActive({ textAlign: "center" }),
            right: editor.isActive({ textAlign: "right" }),
            link: editor.isActive("link"),
            button: editor.isActive("emailButton"),
            color: (editor.getAttributes("textStyle").color as string | undefined) ?? "",
            canUndo: editor.can().undo(),
            canRedo: editor.can().redo(),
            usage: collectUsage(sanitizeEmailDoc(editor.getJSON())),
          }
        : null,
  })

  const missing = useMemo(() => {
    if (!state) return []
    return [
      ...definition.requiredVariables.filter((name) => !state.usage.variables.has(name)),
      ...definition.requiredLinks.filter((name) => !state.usage.links.has(name)),
    ]
  }, [state, definition])

  const required = [...definition.requiredVariables, ...definition.requiredLinks]
  const contentJson = () => JSON.stringify(editor?.getJSON() ?? content)

  const setLink = () => {
    if (!editor) return
    const current = (editor.getAttributes("link").href as string | undefined) ?? "https://"
    const href = window.prompt(t("link-prompt"), current)
    if (href === null) return
    if (href.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run()
      return
    }
    if (!isSafeHref(href.trim())) {
      toast.error(t("link-invalid"))
      return
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: href.trim() }).run()
  }

  // after inserting a block (button, highlighted placeholder) the block stays selected and the
  // next insert would replace it: put the cursor behind it instead
  const moveCursorBehindSelectedBlock = () => {
    if (!editor) return
    const { selection } = editor.state
    if (selection instanceof NodeSelection && selection.node.isBlock) {
      editor.commands.command(({ tr }) => {
        tr.setSelection(Selection.near(tr.doc.resolve(selection.to)))
        return true
      })
    }
  }

  const insertVariable = (value: string) => {
    if (!editor || !value) return
    const [kind, name] = value.split(":")
    if (kind === "inline") editor.chain().focus().insertContent({ type: "variable", attrs: { name } }).run()
    if (kind === "block") {
      editor.chain().focus().insertContent({ type: "variableBlock", attrs: { name } }).run()
      moveCursorBehindSelectedBlock()
    }
  }

  const insertButton = (link: string) => {
    if (!editor || !link) return
    const label = window.prompt(t("button-label-prompt"), labels[link] ?? "")
    if (label === null) return
    if (editor.isActive("emailButton")) {
      editor.chain().focus().updateAttributes("emailButton", { link, label }).run()
    } else {
      editor.chain().focus().insertContent({ type: "emailButton", attrs: { link, label } }).run()
      moveCursorBehindSelectedBlock()
    }
  }

  const showPreview = () =>
    startTransition(async () => {
      const result = await previewEmailContent(organizationId, type, subject, contentJson())
      if (result.error) toast.error(result.error)
      else setPreview(result)
    })

  const sendTest = () =>
    startTransition(async () => {
      const result = await sendTestEmailContent(organizationId, type, subject, contentJson())
      if (result.status === "SUCCESS") toast.success(result.message)
      else toast.error(result.message || t("send-test"))
    })

  const reset = () => {
    if (!window.confirm(t("reset-confirm"))) return
    startTransition(async () => {
      await resetEmailContent(organizationId, type, locale)
    })
  }

  return (
    <div className="flex flex-col gap-y-4">
      <Form
        action={(formData) => {
          // the editor content is not a form field: add it when submitting
          formData.set("content", contentJson())
          action(formData)
        }}
        actionState={actionState}
        onSuccess={() => router.refresh()}
      >
        <Label htmlFor="subject">{t("subject")}</Label>
        <Input id="subject" name="subject" value={subject} onChange={(event) => setSubject(event.target.value)} />
        <p className="text-xs text-muted-foreground">{t("subject-hint")}</p>
        <FieldError actionState={actionState} name="subject" />

        <Label className="mt-2">{t("content")}</Label>
        <div className="email-editor rounded-md border bg-background">
          <div className="flex flex-wrap items-center gap-0.5 border-b p-1" role="toolbar">
            <ToolbarButton
              title={t("undo")}
              disabled={!state?.canUndo}
              onClick={() => editor?.chain().focus().undo().run()}
            >
              <LucideUndo className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("redo")}
              disabled={!state?.canRedo}
              onClick={() => editor?.chain().focus().redo().run()}
            >
              <LucideRedo className="w-4 h-4" />
            </ToolbarButton>
            <Divider />
            <ToolbarButton
              title={t("paragraph")}
              active={state?.paragraph}
              onClick={() => editor?.chain().focus().setParagraph().run()}
            >
              <LucidePilcrow className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("heading-1")}
              active={state?.h1}
              onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
            >
              <LucideHeading1 className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("heading-2")}
              active={state?.h2}
              onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
            >
              <LucideHeading2 className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("heading-3")}
              active={state?.h3}
              onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
            >
              <LucideHeading3 className="w-4 h-4" />
            </ToolbarButton>
            <Divider />
            <ToolbarButton
              title={t("bold")}
              active={state?.bold}
              onClick={() => editor?.chain().focus().toggleBold().run()}
            >
              <LucideBold className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("italic")}
              active={state?.italic}
              onClick={() => editor?.chain().focus().toggleItalic().run()}
            >
              <LucideItalic className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("underline")}
              active={state?.underline}
              onClick={() => editor?.chain().focus().toggleUnderline().run()}
            >
              <LucideUnderline className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("strike")}
              active={state?.strike}
              onClick={() => editor?.chain().focus().toggleStrike().run()}
            >
              <LucideStrikethrough className="w-4 h-4" />
            </ToolbarButton>
            <Divider />
            <ToolbarButton
              title={t("bullet-list")}
              active={state?.bulletList}
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
            >
              <LucideList className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("ordered-list")}
              active={state?.orderedList}
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            >
              <LucideListOrdered className="w-4 h-4" />
            </ToolbarButton>
            <Divider />
            <ToolbarButton
              title={t("align-left")}
              active={state?.left}
              onClick={() => editor?.chain().focus().setTextAlign("left").run()}
            >
              <LucideAlignLeft className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("align-center")}
              active={state?.center}
              onClick={() => editor?.chain().focus().setTextAlign("center").run()}
            >
              <LucideAlignCenter className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("align-right")}
              active={state?.right}
              onClick={() => editor?.chain().focus().setTextAlign("right").run()}
            >
              <LucideAlignRight className="w-4 h-4" />
            </ToolbarButton>
            <Divider />
            <ToolbarButton title={t("link")} active={state?.link} onClick={setLink}>
              <LucideLink className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("unlink")}
              disabled={!state?.link}
              onClick={() => editor?.chain().focus().extendMarkRange("link").unsetLink().run()}
            >
              <LucideUnlink className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title={t("horizontal-rule")}
              onClick={() => editor?.chain().focus().setHorizontalRule().run()}
            >
              <LucideMinus className="w-4 h-4" />
            </ToolbarButton>
            <Divider />
            <div className="flex items-center gap-0.5" role="group" aria-label={t("color")}>
              <button
                type="button"
                title={t("color-default")}
                aria-label={t("color-default")}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => editor?.chain().focus().unsetColor().run()}
                className={`h-5 w-5 rounded-full border bg-background ${state?.color === "" ? "ring-2 ring-ring" : ""}`}
              />
              {EMAIL_TEXT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  title={`${t("color")} ${color}`}
                  aria-label={`${t("color")} ${color}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => editor?.chain().focus().setColor(color).run()}
                  className={`h-5 w-5 rounded-full border ${state?.color === color ? "ring-2 ring-ring" : ""}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <Divider />
            <select
              className="h-8 rounded-md border bg-background px-2 text-sm"
              aria-label={t("insert-variable")}
              value=""
              onChange={(event) => insertVariable(event.target.value)}
            >
              <option value="">{t("insert-variable")} …</option>
              {definition.variables.map((name) => (
                <option key={name} value={`inline:${name}`}>
                  {labels[name] ?? name}
                </option>
              ))}
              <optgroup label={t("insert-variable-box")}>
                {definition.variables.map((name) => (
                  <option key={name} value={`block:${name}`}>
                    {labels[name] ?? name}
                  </option>
                ))}
              </optgroup>
            </select>
            {definition.links.length ? (
              <select
                className="h-8 rounded-md border bg-background px-2 text-sm"
                aria-label={t("insert-button")}
                value=""
                onChange={(event) => insertButton(event.target.value)}
              >
                <option value="">{t("insert-button")} …</option>
                {definition.links.map((name) => (
                  <option key={name} value={name}>
                    {labels[name] ?? name}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
          <EditorContent editor={editor} />
        </div>

        {required.length ? (
          <p className={`text-xs ${missing.length ? "text-destructive font-semibold" : "text-muted-foreground"}`}>
            {t("required", { items: required.map((name) => labels[name] ?? name).join(", ") })}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2 mt-2">
          <SubmitButton label={t("save")} />
        </div>
      </Form>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={pending} onClick={showPreview}>
          <LucideEye className="w-4 h-4" /> {t("preview")}
        </Button>
        <Button type="button" variant="outline" disabled={pending} onClick={sendTest}>
          <LucideSend className="w-4 h-4" /> {t("send-test")}
        </Button>
        {customized ? (
          <Button type="button" variant="ghost" disabled={pending} onClick={reset}>
            <LucideRotateCcw className="w-4 h-4" /> {t("reset")}
          </Button>
        ) : null}
      </div>

      {preview?.html ? (
        <div className="flex flex-col gap-y-2">
          <h3 className="text-lg font-semibold">{t("preview-title")}</h3>
          <p className="text-sm">
            <span className="text-muted-foreground">{t("subject")}:</span> {preview.subject}
          </p>
          <iframe
            title={t("preview-title")}
            sandbox=""
            srcDoc={preview.html}
            className="w-full h-[600px] rounded-md border bg-white"
          />
        </div>
      ) : null}
    </div>
  )
}

export { EmailContentEditor }
