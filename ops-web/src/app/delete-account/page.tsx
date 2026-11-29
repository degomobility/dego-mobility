"use client";

import { FormEvent, useState } from "react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export default function DeleteAccountPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const endpoint = codeSent
        ? "/auth/account-deletion/confirm"
        : "/auth/account-deletion/request";
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(codeSent ? { email, code } : { email }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        message?: string;
      };
      if (!response.ok || body.success === false) {
        throw new Error(body.message || "The deletion request could not be completed.");
      }

      if (codeSent) {
        setNotice("Your DEGO account deletion request has been completed.");
        setCode("");
      } else {
        setCodeSent(true);
        setNotice(
          "If an eligible DEGO account exists for this address, a confirmation code has been emailed.",
        );
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The deletion request could not be completed.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-6 py-12">
      <section className="w-full rounded-2xl border border-slate-700 bg-slate-900 p-8 text-slate-100 shadow-xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
          DEGO Mobility
        </p>
        <h1 className="mt-3 text-3xl font-bold">Request account deletion</h1>
        <p className="mt-4 leading-7 text-slate-300">
          Enter the email address associated with your DEGO customer or driver
          account. We will email a one-time confirmation code before processing
          the request.
        </p>
        <p className="mt-3 leading-7 text-slate-300">
          Account profile, saved contacts, uploaded driver identity documents,
          and precise trip locations will be removed. Records needed for legal,
          payment, safety, or fraud-prevention purposes may be retained in
          anonymized form. Active rides or bookings must be completed or
          cancelled first.
        </p>

        <form className="mt-7 space-y-4" onSubmit={submit}>
          <label className="block text-sm font-medium" htmlFor="deletion-email">
            Account email
          </label>
          <input
            id="deletion-email"
            className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 outline-none focus:border-cyan-400"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            readOnly={codeSent}
          />
          {codeSent && (
            <>
              <label className="block text-sm font-medium" htmlFor="deletion-code">
                Email confirmation code
              </label>
              <input
                id="deletion-code"
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 outline-none focus:border-cyan-400"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />
            </>
          )}
          {!!notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
          {!!error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          <button
            className="w-full rounded-lg bg-rose-700 px-4 py-3 font-semibold hover:bg-rose-600 disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : codeSent
                ? "Confirm account deletion"
                : "Email a confirmation code"}
          </button>
        </form>
      </section>
    </main>
  );
}
