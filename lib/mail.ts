import nodemailer from "nodemailer";
const base = () => process.env.APP_URL || "http://localhost:3000";
// Plain-text only: short, no buttons or HTML, which new senders get filtered for far less often.
async function sendText(to: string, subject: string, text: string) {
  const { SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_USER || !SMTP_PASS) { console.log(`\n📧 [dev mail] to ${to}: ${subject}\n${text}\n`); return; }
  await nodemailer.createTransport({ service: "gmail", auth: { user: SMTP_USER, pass: SMTP_PASS } }).sendMail({ from: `Foresight <${SMTP_USER}>`, to, subject, text });
}
export const mailVerify = (to: string, code: string) => sendText(to, `${code} is your Foresight code`, `Your Foresight verification code is ${code}.\n\nIt expires in 15 minutes. If you didn't sign up, you can ignore this message.`);
export const mailReset = (to: string, tok: string) => sendText(to, "Reset your Foresight password", `Open this link to choose a new password (valid for 1 hour):\n${base()}/reset?token=${tok}\n\nIf you didn't ask for this, you can ignore this message.`);
