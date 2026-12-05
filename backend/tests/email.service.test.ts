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
import {
  createCodeEmail,
  createNoticeEmail,
} from "../src/modules/auth/email.templates";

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

    expect(MailtrapClient).toHaveBeenCalledWith({
      token: "test-api-token",
      sandbox: env.MAILTRAP_SANDBOX,
      sandboxId: env.MAILTRAP_SANDBOX_ID,
    });
    expect(mockSend).toHaveBeenCalledWith({
      from: { email: "no-reply@example.com", name: "DEGO Mobility" },
      to: [{ email: "customer@example.com" }],
      subject: "Verify your email",
      text: "Your DEGO email verification code is 123456. It expires in 10 minutes. Enter it in the DEGO app to continue. If you did not request this code, you can safely ignore this email. DEGO will never ask you to share this code. Need help? Contact degomobility@gmail.com.",
      html: expect.stringContaining("Your DEGO email verification code"),
    });
    expect(mockSend.mock.calls[0][0].html).toContain(
      "https://res.cloudinary.com/le0ehnzr/image/upload/v1794987054/icon.png",
    );
    expect(mockSend.mock.calls[0][0].html).toContain(
      "https://play.google.com/store/apps/details?id=com.dego.degomobility",
    );
    expect(mockSend.mock.calls[0][0].html).toContain(
      "DEGO will never ask for your password or one-time code by email.",
    );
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
      text: "Your password was changed.\n\nIf you did not make this change, contact DEGO support at degomobility@gmail.com. DEGO will never ask for your password or one-time code by email.",
      html: expect.stringContaining("Your password was changed."),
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
      text: "Your password was changed.\n\nIf you did not make this change, contact DEGO support at degomobility@gmail.com. DEGO will never ask for your password or one-time code by email.",
      html: expect.stringContaining("Your password was changed."),
    });
  });

  it("escapes untrusted notice content in HTML", () => {
    const notice = createNoticeEmail(
      "Account update",
      "<script>alert('not safe')</script>",
    );

    expect(notice.html).toContain(
      "&lt;script&gt;alert(&#39;not safe&#39;)&lt;/script&gt;",
    );
    expect(notice.html).not.toContain("<script>alert");
    expect(notice.html).toContain("degomobility@gmail.com");
    expect(notice.html).toContain("transactional email because of activity");
  });

  it("uses the optional web verification URL in the code email", () => {
    const verificationUrl =
      "https://dego.example/verify-email?source=email&campaign=account";
    const email = createCodeEmail(
      "email verification",
      "123456",
      verificationUrl,
    );

    expect(email.html).toContain(
      'href="https://dego.example/verify-email?source=email&amp;campaign=account"',
    );
    expect(email.html).toContain("Verify your email online");
    expect(email.text).toContain(verificationUrl);
  });
});
