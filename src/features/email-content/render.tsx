// Renders an email document (see document.ts) with React-Email. The layout (background,
// card, fonts, button style, footer) is the same for all emails and lives only here;
// the studio edits the content.
import { CSSProperties, Fragment, ReactNode } from "react"
import { Body, Button, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text } from "react-email"
import { EmailBlock, EmailDoc, EmailInline, EmailMark, isSafeHref } from "./document"

export type EmailRenderValues = {
  // placeholder values, e.g. { username: "Helmut" }; always rendered as text, never as HTML
  variables: Record<string, string>
  // URLs for buttons, e.g. { resetLink: "https://..." }
  links: Record<string, string>
}

const COLORS = { text: "#374151", heading: "#14532d", button: "#166534", background: "#f0fdf4", muted: "#6b7280" }

const styles = {
  body: {
    backgroundColor: COLORS.background,
    fontFamily: "Helvetica, Arial, sans-serif",
    margin: 0,
    padding: "24px 8px",
  },
  container: { backgroundColor: "#ffffff", borderRadius: "8px", maxWidth: "600px", padding: "24px" },
  text: { color: COLORS.text, fontSize: "16px", lineHeight: "24px", margin: "0 0 12px" },
  headings: {
    1: { color: COLORS.heading, fontSize: "28px", lineHeight: "36px", margin: "0 0 16px", fontWeight: 700 },
    2: { color: COLORS.heading, fontSize: "22px", lineHeight: "30px", margin: "0 0 12px", fontWeight: 700 },
    3: { color: COLORS.heading, fontSize: "18px", lineHeight: "26px", margin: "16px 0 8px", fontWeight: 600 },
  },
  list: { color: COLORS.text, fontSize: "16px", lineHeight: "24px", margin: "0 0 12px", paddingLeft: "24px" },
  buttonSection: { margin: "8px 0 20px", textAlign: "center" },
  button: {
    backgroundColor: COLORS.button,
    borderRadius: "6px",
    color: "#ffffff",
    display: "inline-block",
    fontSize: "16px",
    fontWeight: 600,
    padding: "12px 20px",
    textDecoration: "none",
  },
  box: {
    border: "1px solid #d1d5db",
    borderRadius: "6px",
    color: "#111827",
    fontSize: "18px",
    fontWeight: 700,
    letterSpacing: "1px",
    lineHeight: "26px",
    margin: "0 0 16px",
    padding: "12px",
    textAlign: "center",
  },
  hr: { borderColor: "#e5e7eb", margin: "20px 0" },
  footer: { color: COLORS.muted, fontSize: "12px", lineHeight: "18px", margin: "16px 0 0", textAlign: "center" },
} satisfies Record<string, CSSProperties | Record<number, CSSProperties>>

const applyMark = (mark: EmailMark, child: ReactNode, key: number): ReactNode => {
  switch (mark.type) {
    case "bold":
      return <strong key={key}>{child}</strong>
    case "italic":
      return <em key={key}>{child}</em>
    case "underline":
      return <u key={key}>{child}</u>
    case "strike":
      return <s key={key}>{child}</s>
    case "textStyle":
      return (
        <span key={key} style={{ color: mark.attrs.color }}>
          {child}
        </span>
      )
    case "link":
      return isSafeHref(mark.attrs.href) ? (
        <Link key={key} href={mark.attrs.href} style={{ color: COLORS.button, textDecoration: "underline" }}>
          {child}
        </Link>
      ) : (
        child
      )
  }
}

const renderInlines = (inlines: EmailInline[] | undefined, values: EmailRenderValues): ReactNode => {
  if (!inlines || inlines.length === 0) return <br />
  return inlines.map((inline, index) => {
    if (inline.type === "hardBreak") return <br key={index} />
    const text = inline.type === "text" ? inline.text : (values.variables[inline.attrs.name] ?? "")
    // links outermost, so that bold/italic/color apply to the link text
    const marks = [...(inline.marks ?? [])].sort((a, b) => (a.type === "link" ? 1 : 0) - (b.type === "link" ? 1 : 0))
    return (
      <Fragment key={index}>{marks.reduce<ReactNode>((child, mark, i) => applyMark(mark, child, i), text)}</Fragment>
    )
  })
}

const fillLabel = (label: string, values: EmailRenderValues) =>
  label.replace(/\{([a-zA-Z][a-zA-Z0-9]*)\}/g, (match, name: string) => values.variables[name] ?? match)

const renderBlocks = (blocks: EmailBlock[], values: EmailRenderValues, inList = false): ReactNode =>
  blocks.map((block, index) => {
    switch (block.type) {
      case "paragraph":
        return (
          <Text
            key={index}
            style={{
              ...styles.text,
              ...(inList ? { margin: 0 } : {}),
              ...(block.attrs?.textAlign ? { textAlign: block.attrs.textAlign } : {}),
            }}
          >
            {renderInlines(block.content, values)}
          </Text>
        )
      case "heading":
        return (
          <Heading
            key={index}
            as={`h${block.attrs.level}`}
            style={{
              ...styles.headings[block.attrs.level],
              ...(block.attrs.textAlign ? { textAlign: block.attrs.textAlign } : {}),
            }}
          >
            {renderInlines(block.content, values)}
          </Heading>
        )
      case "bulletList":
      case "orderedList": {
        const List = block.type === "bulletList" ? "ul" : "ol"
        return (
          <List key={index} style={styles.list}>
            {block.content.map((item, itemIndex) => (
              <li key={itemIndex}>{renderBlocks(item.content, values, true)}</li>
            ))}
          </List>
        )
      }
      case "horizontalRule":
        return <Hr key={index} style={styles.hr} />
      case "emailButton": {
        const href = values.links[block.attrs.link]
        if (!href) return null
        return (
          <Section key={index} style={styles.buttonSection}>
            <Button href={href} style={styles.button}>
              {fillLabel(block.attrs.label, values) || href}
            </Button>
          </Section>
        )
      }
      case "variableBlock": {
        const value = values.variables[block.attrs.name]
        if (!value) return null
        return (
          <Text key={index} style={styles.box}>
            {value}
          </Text>
        )
      }
    }
  })

type EmailDocumentProps = {
  doc: EmailDoc
  values: EmailRenderValues
  preview?: string
  footer?: string
}

export const EmailDocument = ({ doc, values, preview, footer }: EmailDocumentProps) => (
  <Html>
    <Head />
    {preview ? <Preview>{preview}</Preview> : null}
    <Body style={styles.body}>
      <Container style={styles.container}>
        {renderBlocks(doc.content, values)}
        {footer ? <Text style={styles.footer}>{footer}</Text> : null}
      </Container>
    </Body>
  </Html>
)
