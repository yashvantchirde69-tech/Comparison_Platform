import React from 'react';
import { AlertTriangle, ArrowLeft, Database, Lock, Mail, ShieldCheck } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { Breadcrumbs, RevealOnScroll } from '../components/MotionPrimitives';
import { MyPlatformLogo } from '../components/MyPlatformLogo';

export const PrivacyPolicyPage: React.FC = () => {
  const { navigate, siteSettings } = usePlatform();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'Privacy Policy' },
        ]}
      />

      <header className="space-y-4 animate-fade-up">
        <div className="flex items-center gap-3">
          <MyPlatformLogo variant="mark" size="sm" />
          <span className="font-mono text-xs font-semibold text-[#2563EB] dark:text-blue-400 uppercase tracking-wider">
            Legal &amp; Trust · Privacy
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-white tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-400 leading-relaxed max-w-3xl">
          This draft policy explains transparently what data <strong className="text-[#0F172A] dark:text-slate-200">{siteSettings.siteName}</strong> actually collects, stores, and processes when you browse comparisons, explore OTT previews, sign in, or submit an enquiry.
        </p>
        <p className="text-xs text-[#64748B] dark:text-slate-400">
          Effective Date: <span className="font-mono text-[#D97706] dark:text-amber-400">[Owner Confirmation Required]</span> · Region Focus: India (INR)
        </p>
      </header>

      {/* Owner confirmation notice */}
      <RevealOnScroll className="bg-[#FFFBEB] dark:bg-amber-950/30 border border-[#FDE68A] dark:border-amber-800/60 rounded-xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2.5 text-[#92400E] dark:text-amber-300 font-semibold text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Details Requiring Owner Confirmation Before Public Launch</span>
        </div>
        <p className="text-xs sm:text-sm text-[#78350F] dark:text-amber-200/90 leading-relaxed">
          No company registration numbers, physical street addresses, certifications, or legal assertions have been invented. The platform owner must review and confirm the following items before treating this document as a binding public policy:
        </p>
        <ol className="list-decimal pl-5 text-xs sm:text-sm text-[#78350F] dark:text-amber-200/90 space-y-1">
          <li>Actual legal operator or company name (if operating as a registered entity).</li>
          <li>Official monitored contact email address.</li>
          <li>Designated Grievance Officer / privacy contact email address, if applicable.</li>
          <li>Registered or business correspondence address, if applicable.</li>
          <li>Official effective date and last-updated date.</li>
          <li>Applicable governing law and jurisdiction (including formal review under applicable Indian data protection law, where relevant).</li>
          <li>Account deletion request procedure and actual deletion timeline / SLA.</li>
          <li>Data retention periods and privacy enquiry contact details.</li>
        </ol>
      </RevealOnScroll>

      {/* Quick overview cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            icon: ShieldCheck,
            title: 'No Account Required',
            body: 'You can browse all 50 comparison categories, search listings, and explore OTT previews without signing in.',
          },
          {
            icon: Lock,
            title: 'Isolated User Workspace',
            body: 'Signed-in data (saved comparisons, favourites, watchlist, watch history) is isolated per user account.',
          },
          {
            icon: Database,
            title: 'Local Preferences',
            body: 'Theme selection, recent searches, and notification history stay locally in your browser storage.',
          },
        ].map(({ icon: Icon, title, body }) => (
          <div
            key={title}
            className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-2"
          >
            <div className="h-9 w-9 rounded-lg bg-[#DBEAFE] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center">
              <Icon className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">{title}</h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">{body}</p>
          </div>
        ))}
      </div>

      {/* Policy sections */}
      <article className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-6 sm:p-10 space-y-8 text-sm text-[#334155] dark:text-slate-300 leading-relaxed">
        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            1. Information We Collect
          </h2>
          <p>
            Depending on how you use {siteSettings.siteName}, we process only the information required to operate each feature:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-[#0F172A] dark:text-white">Account Information:</strong> When you sign in using Google Sign-In or email and password via Firebase Authentication, we store your account identifier (UID), email address, display name, and optional preferences (preferred city and language).
            </li>
            <li>
              <strong className="text-[#0F172A] dark:text-white">Workspace Records:</strong> Saved comparisons, favourite products/plans, OTT watchlist entries, continue-watching playback progress, and recently viewed catalog items are linked to your isolated account workspace in Cloud Firestore.
            </li>
            <li>
              <strong className="text-[#0F172A] dark:text-white">Contact Enquiries:</strong> Messages submitted via the Contact Us page (name, email, subject, and message text) are saved so authorized administrators can review and respond.
            </li>
            <li>
              <strong className="text-[#0F172A] dark:text-white">Browser Local Storage:</strong> Your light/dark theme preference, recent searches, in-app notification state, and recent OTT browsing history are stored inside your browser&apos;s <span className="font-mono text-xs">localStorage</span>.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            2. How We Use Information
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>To authenticate you and synchronize your personal workspace across sessions and devices.</li>
            <li>To display your saved comparisons, favourites, watchlist, and continue-watching resume positions.</li>
            <li>To respond to data correction notices, enquiries, or support requests submitted through the platform.</li>
            <li>To allow authorized administrators to manage catalog entries, OTT listings, and platform health.</li>
          </ul>
          <p>
            {siteSettings.siteName} does not sell personal user data to third parties and does not run third-party advertising trackers inside this application.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            3. Third-Party Services &amp; External Links
          </h2>
          <p>
            Authentication and cloud database storage are powered by <strong className="text-[#0F172A] dark:text-white">Google Firebase</strong> (Firebase Authentication and Cloud Firestore), subject to Google&apos;s standard infrastructure privacy practices. Fonts are loaded via Google Fonts.
          </p>
          <p>
            Some catalog listings include outbound links to official device brands, telecom operators, OTT providers, banks, or insurers. Once you leave {siteSettings.siteName}, those websites operate under their own privacy policies and terms.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            4. Data Security &amp; Access Controls
          </h2>
          <p>
            Firestore security rules restrict private user records so that each signed-in account can read and update only its own workspace data, while administrative console routes and catalog writes require explicit administrator authorization. No online service can guarantee absolute security, so please protect your account password and avoid sharing sensitive financial or government ID numbers in contact forms.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            5. Your Controls &amp; Choices
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Update your display name, city, and language preference anytime from <button type="button" onClick={() => navigate('account')} className="text-[#2563EB] dark:text-blue-400 font-medium hover:underline cursor-pointer">My Account</button>.</li>
            <li>Remove saved comparisons, favourites, and watchlist entries directly inside your dashboard.</li>
            <li>Clear recent searches, notifications, or theme preferences by clearing your browser site storage or using the in-app clear controls.</li>
            <li>Request assistance with account data deletion by contacting the platform support address below <span className="text-[#D97706] dark:text-amber-400 font-medium">[Owner Confirmation Required for formal deletion SLA]</span>.</li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            6. Contact &amp; Privacy Enquiries
          </h2>
          <p>
            For privacy questions, data correction notices, or removal requests, use the contact channel below or submit a message on our Contact page:
          </p>
          <div className="bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-xl p-4 space-y-1.5 text-xs sm:text-sm">
            <p className="inline-flex items-center gap-2 font-medium text-[#0F172A] dark:text-white">
              <Mail className="h-4 w-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
              <span>{siteSettings.supportEmail}</span>
            </p>
            <p className="text-[#64748B] dark:text-slate-400">
              Legal Entity / Registered Address: <span className="font-mono text-[#D97706] dark:text-amber-400">[Owner Confirmation Required]</span>
            </p>
            <p className="text-[#64748B] dark:text-slate-400">
              Grievance Officer: <span className="font-mono text-[#D97706] dark:text-amber-400">[Owner Confirmation Required]</span>
            </p>
          </div>
        </section>
      </article>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-sm font-medium rounded-lg mp-btn-press cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </button>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('terms')}
            className="text-sm font-medium text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
          >
            Read Terms &amp; Conditions
          </button>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className="px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg mp-btn-press cursor-pointer"
          >
            Contact Us
          </button>
        </div>
      </div>
    </div>
  );
};
