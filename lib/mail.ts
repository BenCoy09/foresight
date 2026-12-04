import nodemailer from "nodemailer";
const base = () => process.env.APP_URL || "http://localhost:3000";
async function send(to: string, subject: string, intro: string, path: string, cta: string) {
  const link = base() + path, { SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_USER || !SMTP_PASS) { console.log(`\n📧 [dev mail] to ${to}: ${subject}\n   ${link}\n`); return; }
  const html = `<div style="font-family:system-ui;max-width:420px;margin:auto;padding:24px"><h2>Foresight</h2><p>${intro}</p><p><a href="${link}" style="background:#35f0a0;color:#04120b;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">${cta}</a></p><p style="color:#777;font-size:13px">If you didn't request this, ignore this email.</p></div>`;
  await nodemailer.createTransport({ service: "gmail", auth: { user: SMTP_USER, pass: SMTP_PASS } }).sendMail({ from: `Foresight <${SMTP_USER}>`, to, subject, html });
}
export const mailVerify = (to: string, tok: string) => send(to, "Verify your Foresight email", "Confirm your email to unlock withdrawals.", `/verify?token=${tok}`, "Verify email");
export const mailReset = (to: string, tok: string) => send(to, "Reset your Foresight password", "Use this link to set a new password. It expires in 1 hour.", `/reset?token=${tok}`, "Reset password");
