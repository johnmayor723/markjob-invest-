/** Placeholder SMS sender: logs messages. Connect an SMS provider (e.g. Termii) before launch. */
export async function sendSms(to: string, text: string) {
  if (process.env.NODE_ENV !== "test") console.info(`[sms] to=${to} ${text}`);
}
