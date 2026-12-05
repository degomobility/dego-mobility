import { MailtrapClient } from "mailtrap";
import nodemailer, { Transporter } from "nodemailer";
import { env } from "../../config/env";
import { createCodeEmail, createNoticeEmail } from "./email.templates";

export class EmailService {
  private static client: MailtrapClient | undefined;
  private static transporter: Transporter | undefined;

  private static getClient(): MailtrapClient {
    if (!env.MAILTRAP_API_TOKEN || !env.EMAIL_FROM) {
      throw new Error(
        "Email delivery is not configured. Set MAILTRAP_API_TOKEN and EMAIL_FROM.",
      );
    }

    if (!this.client) {
      this.client = new MailtrapClient({
        token: env.MAILTRAP_API_TOKEN,
        sandbox: env.MAILTRAP_SANDBOX,
        sandboxId: env.MAILTRAP_SANDBOX_ID,
      });
    }

    return this.client;
  }

  private static getSmtpTransporter(): Transporter {
    if (
      !env.SMTP_HOST ||
      !env.SMTP_USER ||
      !env.SMTP_APP_PASSWORD ||
      !env.EMAIL_FROM
    ) {
      throw new Error(
        "SMTP email delivery is not configured. Set SMTP_HOST, SMTP_USER, SMTP_APP_PASSWORD, and EMAIL_FROM.",
      );
    }

    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_APP_PASSWORD,
        },
      });
    }

    return this.transporter;
  }

  private static async send(
    email: string,
    subject: string,
    text: string,
    html: string,
  ): Promise<void> {
    if (env.EMAIL_PROVIDER === "mailtrap") {
      await this.getClient().send({
        from: { email: env.EMAIL_FROM, name: env.EMAIL_FROM_NAME },
        to: [{ email }],
        subject,
        text,
        html,
      });
      return;
    }

    if (env.EMAIL_PROVIDER === "smtp") {
      await this.getSmtpTransporter().sendMail({
        from: { name: env.EMAIL_FROM_NAME, address: env.EMAIL_FROM },
        to: email,
        subject,
        text,
        html,
      });
      return;
    }

    throw new Error(
      `Unsupported email provider "${env.EMAIL_PROVIDER}". Use "mailtrap" or "smtp".`,
    );
  }

  static async sendCode(
    email: string,
    subject: string,
    purpose: string,
    code: string,
  ): Promise<void> {
    const content = createCodeEmail(
      purpose,
      code,
      env.EMAIL_VERIFICATION_URL,
    );
    await this.send(email, subject, content.text, content.html);
  }

  static async sendNotice(
    email: string,
    subject: string,
    text: string,
  ): Promise<void> {
    const content = createNoticeEmail(subject, text);
    await this.send(email, subject, content.text, content.html);
  }
}
