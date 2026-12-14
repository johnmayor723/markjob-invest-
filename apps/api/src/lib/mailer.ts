/** Placeholder mailer: logs messages. Swap in SMTP, Resend or similar before launch. */
export async function sendMail(to: string, subject: string, text: string) {
  if (process.env.NODE_ENV !== "test") console.info(`[mail] to=${to} subject="${subject}"\n${text}`);
}
