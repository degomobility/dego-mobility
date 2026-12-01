import nodemailer, { Transporter } from "nodemailer";
import { env } from "../../config/env";

export class EmailService {
  private static transporter: Transporter | undefined;

  private static getTransporter(): Transporter {
    if (
      !env.SMTP_HOST ||
      !env.SMTP_USER ||
      !env.SMTP_APP_PASSWORD ||
      !env.EMAIL_FROM_
    ) {
      throw new Error(
        "Email delivery is not configured. Set the SMTP environment variables.",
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

  static async sendCode(
    email: string,
    subject: string,
    purpose: string,
    code: string,
  ): Promise<void> {
    await this.getTransporter().sendMail({
      from: env.EMAIL_FROM_,
      to: email,
      subject,
      text: `Your DEGO ${purpose} code is ${code}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
    });
  }

  static async sendNotice(
    email: string,
    subject: string,
    text: string,
  ): Promise<void> {
    await this.getTransporter().sendMail({
      from: env.EMAIL_FROM_,
      to: email,
      subject,
      text,
    });
  }
}
