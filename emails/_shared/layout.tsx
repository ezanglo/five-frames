import type { ReactNode } from "react";
import { Body, Button, Container, Head, Heading, Hr, Html, Img, Link, Preview, Section, Text } from "react-email";
import { BRAND_COLORS, lockupWidth } from "../../lib/brand/logo";
import { LOGO_HEIGHT, LOGO_URL, SITE_URL } from "./supabase";

/**
 * The shared shell for FiveFrames auth emails: logo, heading, body, one button, the link as
 * plain text, a quiet note and a footer. Colours are the DS01 palette (app/globals.css) written
 * out, because email clients ignore CSS variables. Web fonts are unreliable in email, so
 * headings fall back to Georgia (close to Fraunces) and body text to the system sans.
 */

const color = {
  ink: BRAND_COLORS.ink,
  muted: "#6b6a75",
  violet: BRAND_COLORS.violet,
  white: BRAND_COLORS.white,
  page: "#f5f4f8",
  border: "#e6e4ee",
};

const sans =
  '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const serif = 'Fraunces, Georgia, "Times New Roman", serif';

export function AuthEmail({
  preview,
  heading,
  children,
  action,
  note,
}: {
  preview: string;
  heading: string;
  children: ReactNode;
  action: { label: string; href: string };
  note: ReactNode;
}) {
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: color.page, margin: 0, padding: "32px 12px", fontFamily: sans }}>
        <Container
          style={{
            maxWidth: 480,
            backgroundColor: color.white,
            border: `1px solid ${color.border}`,
            borderRadius: 16,
            padding: "36px 32px 32px",
          }}
        >
          <Img
            src={LOGO_URL}
            alt="FiveFrames"
            width={Math.round(lockupWidth(LOGO_HEIGHT))}
            height={LOGO_HEIGHT}
            style={{ display: "block", border: 0 }}
          />
          <Heading
            as="h1"
            style={{
              fontFamily: serif,
              fontSize: 26,
              lineHeight: "32px",
              fontWeight: 600,
              color: color.ink,
              margin: "32px 0 12px",
            }}
          >
            {heading}
          </Heading>
          {children}
          <Section style={{ margin: "28px 0 24px" }}>
            <Button
              href={action.href}
              style={{
                backgroundColor: color.violet,
                color: color.white,
                fontSize: 16,
                fontWeight: 600,
                lineHeight: "24px",
                padding: "12px 24px",
                borderRadius: 999,
                textDecoration: "none",
                display: "inline-block",
              }}
            >
              {action.label}
            </Button>
          </Section>
          <Text style={{ ...small, margin: "0 0 4px" }}>Button not working? Paste this link into your browser:</Text>
          <Text style={{ ...small, margin: 0, wordBreak: "break-all" }}>
            <Link href={action.href} style={{ color: color.violet, textDecoration: "underline" }}>
              {action.href}
            </Link>
          </Text>
          <Hr style={{ borderTop: `1px solid ${color.border}`, margin: "28px 0 20px" }} />
          <Text style={{ ...small, margin: 0 }}>{note}</Text>
        </Container>
        <Text style={{ ...small, textAlign: "center", margin: "20px 0 0" }}>
          <Link href={SITE_URL} style={{ color: color.muted, textDecoration: "none" }}>
            FiveFrames
          </Link>
          {" · Five photos per guest, from any event."}
        </Text>
      </Body>
    </Html>
  );
}

const small = { fontSize: 13, lineHeight: "20px", color: color.muted } as const;

/** A paragraph in the email body. */
export function Paragraph({ children }: { children: ReactNode }) {
  return <Text style={{ fontSize: 16, lineHeight: "24px", color: color.ink, margin: "0 0 12px" }}>{children}</Text>;
}

/** The recipient's address, set in the body. */
export function Address({ children }: { children: ReactNode }) {
  return <strong style={{ fontWeight: 600 }}>{children}</strong>;
}
