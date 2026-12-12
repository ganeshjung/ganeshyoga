// Tiptap nodes for the parts of an email the studio must not type by hand:
// - variable:      inline placeholder, e.g. {username}, filled in when sending
// - variableBlock: a placeholder as highlighted block, e.g. the verification code
// - emailButton:   a button whose URL comes from the system (e.g. the password reset link)
// They match the node types of document.ts.
import { mergeAttributes, Node } from "@tiptap/react"

type LabelOptions = { labels: Record<string, string> }

const labelOf = (labels: Record<string, string>, name: string) => labels[name] ?? name

export const Variable = Node.create<LabelOptions>({
  name: "variable",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addOptions: () => ({ labels: {} }),
  addAttributes: () => ({
    name: { default: "", parseHTML: (element) => element.getAttribute("data-variable"), renderHTML: () => ({}) },
  }),
  parseHTML: () => [{ tag: "span[data-variable]" }],
  renderHTML({ node, HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-variable": node.attrs.name,
        class: "email-variable",
        contenteditable: "false",
      }),
      labelOf(this.options.labels, node.attrs.name),
    ]
  },
  renderText({ node }) {
    return `{${node.attrs.name}}`
  },
})

export const VariableBlock = Node.create<LabelOptions>({
  name: "variableBlock",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addOptions: () => ({ labels: {} }),
  addAttributes: () => ({
    name: { default: "", parseHTML: (element) => element.getAttribute("data-variable-block"), renderHTML: () => ({}) },
  }),
  parseHTML: () => [{ tag: "div[data-variable-block]" }],
  renderHTML({ node, HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-variable-block": node.attrs.name, class: "email-variable-block" }),
      labelOf(this.options.labels, node.attrs.name),
    ]
  },
})

export const EmailButton = Node.create<LabelOptions>({
  name: "emailButton",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addOptions: () => ({ labels: {} }),
  addAttributes: () => ({
    link: { default: "", parseHTML: (element) => element.getAttribute("data-email-button"), renderHTML: () => ({}) },
    label: { default: "", parseHTML: (element) => element.getAttribute("data-label"), renderHTML: () => ({}) },
  }),
  parseHTML: () => [{ tag: "div[data-email-button]" }],
  renderHTML({ node, HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-email-button": node.attrs.link,
        "data-label": node.attrs.label,
        class: "email-button",
      }),
      ["span", { class: "email-button-label" }, node.attrs.label || labelOf(this.options.labels, node.attrs.link)],
      ["span", { class: "email-button-link" }, `→ ${labelOf(this.options.labels, node.attrs.link)}`],
    ]
  },
})
