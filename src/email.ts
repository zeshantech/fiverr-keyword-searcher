import nodemailer from 'nodemailer';
import { env } from './env';

export async function sendEmailWithAttachment(filePath: string) {
  if (!env.SMTP_HOST || !env.SMTP_PORT || !env.SMTP_USER || !env.SMTP_PASS || !env.EMAIL_FROM || !env.EMAIL_TO) {
    console.warn('SMTP or email env vars missing. Skipping email send.');
    return { sent: false, reason: 'missing_env' } as const;
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: parseInt(env.SMTP_PORT, 10),
    secure: parseInt(env.SMTP_PORT, 10) === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });

  const info = await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: env.EMAIL_TO,
    subject: 'Fiverr Keyword Report',
    text: 'Attached is the latest Fiverr keyword report.',
    attachments: [
      { path: filePath },
    ],
  });

  return { sent: true, messageId: info.messageId } as const;
}
