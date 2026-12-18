import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import nodemailer from "nodemailer";

export interface Mail {
  to: string;
  subject: string;
  /** Lead sentence above the button. */
  intro: string;
  action: { label: string; url: string };
  /** Small print under the button. */
  outro: string;
}
export interface Mailer {
  send(mail: Mail): Promise<void>;
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function renderMail(mail: Mail) {
  const { label, url } = mail.action;
  return {
    text: `${mail.intro}\n\n${label}: ${url}\n\n${mail.outro}\n\nrunify.icu`,
    html: `<!doctype html><html><body style="margin:0;padding:32px 16px;background:#f4f5f2;font-family:system-ui,sans-serif;color:#16211c"><div style="max-width:480px;margin:auto;background:#fff;border-radius:12px;padding:32px"><p style="margin:0 0 24px;font-size:16px;line-height:1.5">${escapeHtml(mail.intro)}</p><p style="margin:0 0 24px"><a href="${escapeHtml(url)}" style="display:inline-block;background:#0b6b4f;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">${escapeHtml(label)}</a></p><p style="margin:0;font-size:13px;line-height:1.5;color:#5b6660">${escapeHtml(mail.outro)}</p></div></body></html>`,
  };
}

/** Delivers through any SMTP provider. */
export function smtpMailer(config: { url: string; from: string }): Mailer {
  const transport = nodemailer.createTransport(config.url);
  return {
    async send(mail) {
      await transport.sendMail({
        from: config.from,
        to: mail.to,
        subject: mail.subject,
        ...renderMail(mail),
      });
    },
  };
}

/** Development only: one JSON file per message, newest last when sorted by name. */
export function fileMailer(dir: string): Mailer {
  let sequence = 0;
  return {
    async send(mail) {
      await mkdir(dir, { recursive: true });
      const name = `${Date.now()}-${String(sequence++).padStart(4, "0")}.json`;
      await writeFile(join(dir, name), JSON.stringify(mail, null, 2));
    },
  };
}

/** Test double that keeps messages in memory. */
export function memoryMailer(): Mailer & { sent: Mail[] } {
  const sent: Mail[] = [];
  return {
    sent,
    async send(mail) {
      sent.push(mail);
    },
  };
}
