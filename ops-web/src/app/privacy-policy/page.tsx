import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | DEGO Mobility",
  description:
    "Learn how DEGO Mobility collects, uses, shares, and protects personal information.",
};

const sections = [
  {
    title: "Information we collect",
    paragraphs: [
      "Depending on how you use DEGO, we may collect account and contact details such as your name, phone number, email address, and profile information; authentication and security records; and information you choose to provide, such as saved places and trusted contacts.",
      "When you use a mobility or related service, we process booking details such as pickup and destination addresses, location coordinates, trip or service status, timestamps, fare, payment status, and ratings or comments. Location information is used to estimate, dispatch, and provide the service, including showing relevant trip progress.",
      "For driver and service-partner onboarding, we may collect identity, licensing, address, vehicle, and verification information, including documents and images submitted for review. We also maintain operational and security records needed to run the services and investigate issues.",
      "Payment records may include the amount, currency, method, status, and provider reference. The current ride payment flow supports cash; the policy does not imply that DEGO stores full payment-card details.",
    ],
  },
  {
    title: "How we use information",
    paragraphs: [
      "We use information to create and secure accounts; verify email addresses; recover accounts; respond to account-deletion requests; match customers with drivers or other service partners; provide bookings, location updates, and support; calculate fares and record payments; review partner eligibility; and maintain service quality and safety.",
      "We may also use information to detect misuse, troubleshoot the platform, protect users and DEGO, meet legal obligations, and resolve disputes. We send service and security messages such as verification, password-reset, deletion-confirmation, and account-security emails.",
    ],
  },
  {
    title: "How information is shared",
    paragraphs: [
      "We share the information needed to provide a requested service with the relevant customer, driver, delivery or other service partner. For example, trip participants may receive the location and booking details needed to complete that trip. Authorized DEGO staff may access information for operations, onboarding reviews, support, safety, and administration.",
      "We use service providers to operate the platform, host or store information, and deliver service emails. Those providers process information for the services they provide to DEGO. We may also disclose information when required by law or when reasonably necessary to protect people, investigate suspected fraud or safety issues, or enforce our rights.",
    ],
  },
  {
    title: "Location information",
    paragraphs: [
      "Location is important to booking, dispatch, navigation-related features, and trip progress. The app may use precise location when you use a feature that needs it, subject to your device permissions. Drivers can submit location while using driver services; customers may receive relevant location updates for an assigned trip. You can manage device location permissions in your phone settings, though disabling them may prevent location-dependent features from working.",
    ],
  },
  {
    title: "Retention and account deletion",
    paragraphs: [
      "We retain personal information for as long as needed to provide the services and for legitimate operational, safety, financial, dispute-resolution, and legal purposes. The period depends on the type of information and why it is needed. Some records may be retained in anonymized form where appropriate or required.",
      "Customers and drivers can request account deletion through our public deletion page. An email confirmation code is required, and an active ride or booking may need to be completed or cancelled first. When a deletion request is completed, account details, saved contacts, driver identity uploads, and precise trip locations are removed or anonymized as applicable. Certain financial, safety, or operational records may remain in anonymized form where required.",
    ],
  },
  {
    title: "Your choices and requests",
    paragraphs: [
      "You can update certain profile details in the app, manage location permissions through your device, and request access to, correction of, or deletion of personal information by contacting us. The rights available to you depend on the laws that apply to your location. We may need to verify your identity before responding.",
      "To request account deletion, use the dedicated deletion form. You may also contact us by email for privacy questions or other data requests.",
    ],
  },
  {
    title: "Security",
    paragraphs: [
      "We use safeguards intended to protect personal information against unauthorized access, alteration, disclosure, or loss. Passwords are stored as password hashes rather than readable passwords, and account verification, recovery, and deletion codes are stored as hashes. No online service can guarantee absolute security.",
    ],
  },
  {
    title: "Changes to this policy",
    paragraphs: [
      "We may update this policy as our services or legal obligations change. The latest version will be published on this page with its updated date. Material changes may also be communicated through the services where appropriate.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-12 sm:py-16">
      <header className="mb-10 border-b border-slate-800 pb-8">
        <Link
          className="text-sm font-semibold text-cyan-300 hover:text-cyan-200"
          href="/"
        >
          DEGO Mobility
        </Link>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm text-slate-400">
          Last updated: November 29, 2026
        </p>
        <p className="mt-5 max-w-3xl leading-7 text-slate-300">
          This policy explains how DEGO Urban Mobility Technologies Inc.
          (&quot;DEGO,&quot; &quot;we,&quot; or &quot;us&quot;) handles
          personal information when you use DEGO mobile apps, websites, and
          mobility and related services.
        </p>
      </header>

      <div className="space-y-9">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-xl font-semibold text-white">{section.title}</h2>
            <div className="mt-3 space-y-3 text-base leading-7 text-slate-300">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}

        <section>
          <h2 className="text-xl font-semibold text-white">Contact DEGO</h2>
          <p className="mt-3 leading-7 text-slate-300">
            For privacy questions or personal-information requests, email{" "}
            <a
              className="font-medium text-cyan-300 underline underline-offset-4 hover:text-cyan-200"
              href="mailto:degomobility@gmail.com"
            >
              degomobility@gmail.com
            </a>
            .
          </p>
          <p className="mt-3 leading-7 text-slate-300">
            You can also{" "}
            <Link
              className="font-medium text-cyan-300 underline underline-offset-4 hover:text-cyan-200"
              href="/delete-account"
            >
              request account deletion
            </Link>
            .
          </p>
        </section>
      </div>

      <footer className="mt-12 border-t border-slate-800 pt-6 text-sm text-slate-500">
        <Link className="hover:text-slate-300" href="/">
          Return to DEGO
        </Link>
      </footer>
    </main>
  );
}
