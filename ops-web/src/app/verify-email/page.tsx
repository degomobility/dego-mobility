"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
  resendEmailVerification,
  verifyEmailAddress,
} from "../../lib/api";

const LOGO_URL =
  "https://res.cloudinary.com/le0ehnzr/image/upload/v1794987054/icon.png";
const APP_URL = "https://play.google.com/store/apps/details?id=com.dego.degomobility";

export default function VerifyEmailPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      await verifyEmailAddress(email.trim().toLowerCase(), code);
      setVerified(true);
      setNotice("Your email is verified. You can now sign in to DEGO.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "We could not verify your email. Check the code and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function resendCode() {
    setError("");
    setNotice("");
    setLoading(true);
    try {
      await resendEmailVerification(email.trim().toLowerCase());
      setNotice(
        "If verification is needed, a new code has been sent to this email address.",
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "We could not resend the code. Try again shortly.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-slate-100">
      <section className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl sm:p-10">
        <div className="mb-8 flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={LOGO_URL}
            alt="DEGO Mobility"
            width={56}
            height={56}
            className="rounded-2xl"
          />
          <div>
            <p className="text-sm font-bold tracking-[0.18em] text-cyan-300">
              DEGO MOBILITY
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Secure account verification
            </p>
          </div>
        </div>

        {verified ? (
          <div role="status">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-400/15 text-2xl text-emerald-300">
              ✓
            </div>
            <h1 className="text-3xl font-bold">Email verified</h1>
            <p className="mt-4 leading-7 text-slate-300">{notice}</p>
            <a
              href={APP_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-7 inline-flex w-full justify-center rounded-xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Get DEGO on Google Play
            </a>
          </div>
        ) : (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
              One last step
            </p>
            <h1 className="mt-3 text-3xl font-bold">Verify your email</h1>
            <p className="mt-4 leading-7 text-slate-300">
              Enter the email address you registered with and the 6-digit code
              we sent you. You can complete verification here even if you
              started registration in the DEGO mobile app.
            </p>

            <form className="mt-7 space-y-5" onSubmit={submit}>
              <div>
                <label
                  className="mb-2 block text-sm font-medium text-slate-200"
                  htmlFor="verification-email"
                >
                  Account email
                </label>
                <input
                  id="verification-email"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-cyan-400"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={loading}
                />
              </div>

              <div>
                <label
                  className="mb-2 block text-sm font-medium text-slate-200"
                  htmlFor="verification-code"
                >
                  6-digit verification code
                </label>
                <input
                  id="verification-code"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-center font-mono text-2xl tracking-[0.45em] outline-none transition placeholder:text-slate-600 focus:border-cyan-400"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  disabled={loading}
                />
              </div>

              {notice && (
                <p role="status" className="text-sm leading-6 text-emerald-300">
                  {notice}
                </p>
              )}
              {error && (
                <p role="alert" className="text-sm leading-6 text-rose-300">
                  {error}
                </p>
              )}

              <button
                className="w-full rounded-xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                type="submit"
                disabled={loading}
              >
                {loading ? "Please wait..." : "Verify email"}
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
              <button
                type="button"
                className="font-medium text-cyan-300 hover:text-cyan-200 disabled:opacity-60"
                onClick={resendCode}
                disabled={loading || !email.trim()}
              >
                Resend verification code
              </button>
              <Link
                href="/"
                className="text-slate-400 transition hover:text-white"
              >
                Back to DEGO
              </Link>
            </div>
            <p className="mt-7 border-t border-slate-800 pt-5 text-xs leading-5 text-slate-500">
              Your code expires after 10 minutes. Never share it with anyone.
              Need help? Contact{" "}
              <a
                className="text-cyan-300 hover:text-cyan-200"
                href="mailto:degomobility@gmail.com"
              >
                DEGO support
              </a>
              .
            </p>
          </>
        )}
      </section>
    </main>
  );
}
