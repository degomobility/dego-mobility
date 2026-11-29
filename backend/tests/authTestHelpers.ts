import request from "supertest";
import { EmailService } from "../src/modules/auth/email.service";

const sentCodes = new Map<string, string>();

export function mockEmailDelivery(): void {
  sentCodes.clear();
  jest.spyOn(EmailService, "sendCode").mockImplementation(
    async (email, _subject, purpose, code) => {
      sentCodes.set(`${email}:${purpose}`, code);
    },
  );
  jest.spyOn(EmailService, "sendNotice").mockResolvedValue();
}

export async function registerAndVerify(
  app: Parameters<typeof request>[0],
  input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role?: "CUSTOMER" | "DRIVER";
    licenseNumber?: string;
  },
) {
  const registered = await request(app)
    .post("/api/v1/auth/register")
    .send(input);
  if (registered.status !== 201) {
    throw new Error(registered.body.message || "Test account registration failed.");
  }
  const code = sentCodes.get(`${input.email.toLowerCase()}:email verification`);
  if (!code) throw new Error("The test verification code was not captured.");
  const verified = await request(app)
    .post("/api/v1/auth/verify-email")
    .send({ email: input.email, code });
  if (verified.status !== 200) {
    throw new Error(
      `Test account email verification failed (${verified.status}): ${JSON.stringify(verified.body)}`,
    );
  }
  return { registration: registered.body.data, auth: verified.body.data };
}

export function capturedCode(email: string, purpose: string): string | undefined {
  return sentCodes.get(`${email.toLowerCase()}:${purpose}`);
}
