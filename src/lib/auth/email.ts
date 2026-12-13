import nodemailer from "nodemailer"
import { sendViaSequenzy } from "./sequenzy"

interface MailOptions {
  to: string
  subject: string
  html: string
}

function shouldUseSequenzy(): boolean {
  const provider = process.env.EMAIL_PROVIDER?.toLowerCase()
  if (provider === "sequenzy") return true
  if (provider === "smtp") return false
  return Boolean(process.env.SEQUENZY_API_KEY && !process.env.SMTP_HOST)
}

export async function sendMail({
  to,
  subject,
  html,
}: MailOptions): Promise<void> {
  if (shouldUseSequenzy()) {
    const apiKey = process.env.SEQUENZY_API_KEY
    if (!apiKey) {
      throw new Error("SEQUENZY_API_KEY is required when EMAIL_PROVIDER=sequenzy")
    }
    const from =
      process.env.SEQUENZY_FROM || process.env.EMAIL_FROM || process.env.SMTP_USER
    if (!from) {
      throw new Error("EMAIL_FROM or SEQUENZY_FROM is required for Sequenzy")
    }
    await sendViaSequenzy(
      { from, to, subject, html },
      { apiKey, apiUrl: process.env.SEQUENZY_API_URL }
    )
    return
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    html,
  })
}
