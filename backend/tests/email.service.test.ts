const mockSend = jest.fn();
const mockSendMail = jest.fn();

jest.mock("mailtrap", () => ({
  MailtrapClient: jest.fn().mockImplementation(() => ({
    send: mockSend,
  })),
}));

jest.mock("nodemailer", () => ({
  __esModule: true,
  default: {
    createTransport: jest.fn(() => ({
      sendMail: mockSendMail,
    })),
  },
}));

import { MailtrapClient } from "mailtrap";
import { env } from "../src/config/env";
import { EmailService } from "../src/modules/auth/email.service";

describe("EmailService", () => {
  beforeEach(() => {
    mockSend.mockReset().mockResolvedValue(undefined);
    mockSendMail.mockReset().mockResolvedValue(undefined);
    env.EMAIL_PROVIDER = "mailtrap";
    env.MAILTRAP_API_TOKEN = "test-api-token";
    env.EMAIL_FROM = "no-reply@example.com";
    env.EMAIL_FROM_NAME = "DEGO Mobility";
  });

  it("reports missing Mailtrap configuration", async () => {
    env.MAILTRAP_API_TOKEN = "";

    await expect(
      EmailService.sendNotice("customer@example.com", "Notice", "Message"),
    ).rejects.toThrow(
      "Email delivery is not configured. Set MAILTRAP_API_TOKEN and EMAIL_FROM.",
    );
  });

  it("sends verification codes through the Mailtrap API", async () => {
    await EmailService.sendCode(
      "customer@example.com",
      "Verify your email",
      "email verification",
      "123456",
    );

    expect(MailtrapClient).toHaveBeenCalledWith({ token: "test-api-token" });
    expect(mockSend).toHaveBeenCalledWith({
      from: { email: "no-reply@example.com", name: "DEGO Mobility" },
      to: [{ email: "customer@example.com" }],
      subject: "Verify your email",
      text: "Your DEGO email verification code is 123456. It expires in 10 minutes. If you did not request this, you can ignore this email.",
    });
  });

  it("sends through configured SMTP when selected", async () => {
    env.EMAIL_PROVIDER = "smtp";
    env.SMTP_HOST = "smtp.gmail.com";
    env.SMTP_PORT = 465;
    env.SMTP_SECURE = true;
    env.SMTP_USER = "sender@example.com";
    env.SMTP_APP_PASSWORD = "test-app-password";

    await EmailService.sendNotice(
      "customer@example.com",
      "Security notice",
      "Your password was changed.",
    );

    expect(mockSendMail).toHaveBeenCalledWith({
      from: { name: "DEGO Mobility", address: "no-reply@example.com" },
      to: "customer@example.com",
      subject: "Security notice",
      text: "Your password was changed.",
    });
  });

  it("sends notices through the Mailtrap API", async () => {
    await EmailService.sendNotice(
      "customer@example.com",
      "Security notice",
      "Your password was changed.",
    );

    expect(mockSend).toHaveBeenCalledWith({
      from: { email: "no-reply@example.com", name: "DEGO Mobility" },
      to: [{ email: "customer@example.com" }],
      subject: "Security notice",
      text: "Your password was changed.",
    });
  });
});
