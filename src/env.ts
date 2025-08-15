import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';

dotenv.config();

export type AppEnv = {
  OPENAI_API_KEY?: string;
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  SMTP_USER?: string;
  SMTP_PASS?: string;
  EMAIL_TO?: string;
  EMAIL_FROM?: string;
  HEADLESS?: string; // 'true' | 'false'
};

export const env: AppEnv = {
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS,
  EMAIL_TO: process.env.EMAIL_TO || 'zeshanshakil0@gmail.com',
  EMAIL_FROM: process.env.EMAIL_FROM,
  HEADLESS: process.env.HEADLESS ?? 'true',
};

export function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function reportsPath(): string {
  const dir = path.resolve('reports');
  ensureDir(dir);
  return dir;
}
