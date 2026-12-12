// Email content is stored as a Tiptap (ProseMirror) JSON document. Only the elements below
// are allowed; sanitizeEmailDoc() rebuilds a document from untrusted input and drops
// everything else, so neither the editor nor a manipulated request can put arbitrary HTML
// into an email.

export const EMAIL_TEXT_COLORS = ["#14532d", "#166534", "#6b7280", "#111827", "#991b1b", "#1d4ed8"] as const

export type TextAlign = "left" | "center" | "right"

export type EmailMark =
  | { type: "bold" }
  | { type: "italic" }
  | { type: "underline" }
  | { type: "strike" }
  | { type: "link"; attrs: { href: string } }
  | { type: "textStyle"; attrs: { color: string } }

export type EmailInline =
  | { type: "text"; text: string; marks?: EmailMark[] }
  | { type: "variable"; attrs: { name: string }; marks?: EmailMark[] }
  | { type: "hardBreak" }

export type EmailBlock =
  | { type: "paragraph"; attrs?: { textAlign?: TextAlign }; content?: EmailInline[] }
  | { type: "heading"; attrs: { level: 1 | 2 | 3; textAlign?: TextAlign }; content?: EmailInline[] }
  | { type: "bulletList"; content: EmailListItem[] }
  | { type: "orderedList"; content: EmailListItem[] }
  | { type: "horizontalRule" }
  | { type: "emailButton"; attrs: { link: string; label: string } }
  | { type: "variableBlock"; attrs: { name: string } }

export type EmailListItem = { type: "listItem"; content: EmailBlock[] }

export type EmailDoc = { type: "doc"; content: EmailBlock[] }

const MAX_DEPTH = 8
const MAX_TEXT_LENGTH = 20_000
const MAX_NODES = 5_000

type Obj = Record<string, unknown>
const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value)
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const NAME_PATTERN = /^[a-zA-Z][a-zA-Z0-9]{0,40}$/

export const isSafeHref = (href: string) => /^(https?:\/\/|mailto:)[^\s<>"']+$/i.test(href) && href.length <= 2000

class Budget {
  nodes = 0
  take() {
    this.nodes += 1
    if (this.nodes > MAX_NODES) throw new Error("email content too large")
  }
}

const sanitizeAlign = (attrs: unknown): TextAlign | undefined => {
  const value = isObj(attrs) ? attrs.textAlign : undefined
  return value === "center" || value === "right" || value === "left" ? value : undefined
}

const sanitizeMarks = (marks: unknown): EmailMark[] | undefined => {
  const result: EmailMark[] = []
  for (const mark of asArray(marks)) {
    if (!isObj(mark)) continue
    const attrs = isObj(mark.attrs) ? mark.attrs : {}
    switch (mark.type) {
      case "bold":
      case "italic":
      case "underline":
      case "strike":
        result.push({ type: mark.type })
        break
      case "link":
        if (typeof attrs.href === "string" && isSafeHref(attrs.href)) {
          result.push({ type: "link", attrs: { href: attrs.href } })
        }
        break
      case "textStyle":
        if (typeof attrs.color === "string" && (EMAIL_TEXT_COLORS as readonly string[]).includes(attrs.color)) {
          result.push({ type: "textStyle", attrs: { color: attrs.color } })
        }
        break
    }
  }
  return result.length ? result : undefined
}

const sanitizeInlines = (content: unknown, budget: Budget): EmailInline[] | undefined => {
  const result: EmailInline[] = []
  for (const node of asArray(content)) {
    if (!isObj(node)) continue
    budget.take()
    if (node.type === "text" && typeof node.text === "string" && node.text.length > 0) {
      const marks = sanitizeMarks(node.marks)
      result.push({ type: "text", text: node.text.slice(0, MAX_TEXT_LENGTH), ...(marks ? { marks } : {}) })
    } else if (node.type === "variable" && isObj(node.attrs) && typeof node.attrs.name === "string") {
      if (!NAME_PATTERN.test(node.attrs.name)) continue
      const marks = sanitizeMarks(node.marks)
      result.push({ type: "variable", attrs: { name: node.attrs.name }, ...(marks ? { marks } : {}) })
    } else if (node.type === "hardBreak") {
      result.push({ type: "hardBreak" })
    }
  }
  return result.length ? result : undefined
}

const sanitizeBlocks = (content: unknown, budget: Budget, depth: number): EmailBlock[] => {
  if (depth > MAX_DEPTH) return []
  const result: EmailBlock[] = []
  for (const node of asArray(content)) {
    if (!isObj(node)) continue
    budget.take()
    const attrs = isObj(node.attrs) ? node.attrs : {}
    switch (node.type) {
      case "paragraph": {
        const textAlign = sanitizeAlign(attrs)
        const inlines = sanitizeInlines(node.content, budget)
        result.push({
          type: "paragraph",
          ...(textAlign ? { attrs: { textAlign } } : {}),
          ...(inlines ? { content: inlines } : {}),
        })
        break
      }
      case "heading": {
        const level = attrs.level === 1 || attrs.level === 2 || attrs.level === 3 ? attrs.level : 2
        const textAlign = sanitizeAlign(attrs)
        const inlines = sanitizeInlines(node.content, budget)
        result.push({
          type: "heading",
          attrs: { level, ...(textAlign ? { textAlign } : {}) },
          ...(inlines ? { content: inlines } : {}),
        })
        break
      }
      case "bulletList":
      case "orderedList": {
        const items: EmailListItem[] = []
        for (const item of asArray(node.content)) {
          if (!isObj(item) || item.type !== "listItem") continue
          budget.take()
          const blocks = sanitizeBlocks(item.content, budget, depth + 1)
          items.push({ type: "listItem", content: blocks.length ? blocks : [{ type: "paragraph" }] })
        }
        if (items.length) result.push({ type: node.type, content: items })
        break
      }
      case "horizontalRule":
        result.push({ type: "horizontalRule" })
        break
      case "emailButton":
        if (typeof attrs.link === "string" && NAME_PATTERN.test(attrs.link)) {
          const label = typeof attrs.label === "string" ? attrs.label.slice(0, 200) : ""
          result.push({ type: "emailButton", attrs: { link: attrs.link, label } })
        }
        break
      case "variableBlock":
        if (typeof attrs.name === "string" && NAME_PATTERN.test(attrs.name)) {
          result.push({ type: "variableBlock", attrs: { name: attrs.name } })
        }
        break
    }
  }
  return result
}

export const sanitizeEmailDoc = (input: unknown): EmailDoc => {
  if (!isObj(input) || input.type !== "doc") throw new Error("not an email document")
  const content = sanitizeBlocks(input.content, new Budget(), 0)
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] }
}

// variables and links used in a document, to check the required ones before saving
export const collectUsage = (doc: EmailDoc) => {
  const variables = new Set<string>()
  const links = new Set<string>()
  const visitInlines = (inlines?: EmailInline[]) =>
    inlines?.forEach((inline) => inline.type === "variable" && variables.add(inline.attrs.name))
  const visitBlocks = (blocks: EmailBlock[]) => {
    for (const block of blocks) {
      if (block.type === "paragraph" || block.type === "heading") visitInlines(block.content)
      else if (block.type === "bulletList" || block.type === "orderedList")
        block.content.forEach((item) => visitBlocks(item.content))
      else if (block.type === "emailButton") links.add(block.attrs.link)
      else if (block.type === "variableBlock") variables.add(block.attrs.name)
    }
  }
  visitBlocks(doc.content)
  return { variables, links }
}

// "{name}" placeholders in plain text (subject)
export const fillPlaceholders = (text: string, values: Record<string, string>) =>
  text.replace(/\{([a-zA-Z][a-zA-Z0-9]*)\}/g, (match, name: string) => values[name] ?? match)
