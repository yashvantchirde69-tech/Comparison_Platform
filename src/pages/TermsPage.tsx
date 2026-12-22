import React from 'react';
import { AlertTriangle, ArrowLeft, FileText, Info, Scale, Tv } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { Breadcrumbs, RevealOnScroll } from '../components/MotionPrimitives';
import { MyPlatformLogo } from '../components/MyPlatformLogo';

export const TermsPage: React.FC = () => {
  const { navigate, siteSettings } = usePlatform();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'Terms & Conditions' },
        ]}
      />

      <header className="space-y-4 animate-fade-up">
        <div className="flex items-center gap-3">
          <MyPlatformLogo variant="mark" size="sm" />
          <span className="font-mono text-xs font-semibold text-[#2563EB] dark:text-blue-400 uppercase tracking-wider">
            Legal &amp; Trust · Terms
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-white tracking-tight">
          Terms &amp; Conditions
        </h1>
        <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-400 leading-relaxed max-w-3xl">
          These draft terms outline acceptable use, data disclaimers, and user responsibilities when accessing <strong className="text-[#0F172A] dark:text-slate-200">{siteSettings.siteName}</strong>.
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
          No business registration details, physical addresses, legal jurisdictions, or warranties have been fabricated. Before publishing publicly or accepting commercial traffic, the platform owner should confirm and have legal counsel review:
        </p>
        <ul className="list-disc pl-5 text-xs sm:text-sm text-[#78350F] dark:text-amber-200/90 space-y-1">
          <li>Legal entity name and registered address of the service operator.</li>
          <li>Governing law and courts/jurisdiction for resolving disputes.</li>
          <li>Official contact email for legal notices, takedown requests, and copyright enquiries.</li>
          <li>Effective date and commercial/affiliate disclosure wording (if affiliate links or sponsorships are introduced later).</li>
          <li>Specific liability limitations and eligibility requirements applicable to your operating model.</li>
        </ul>
      </RevealOnScroll>

      {/* Key highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            icon: Info,
            title: 'Informational Reference',
            body: 'Comparison entries and INR figures are provided for research convenience and should be confirmed with official providers.',
          },
          {
            icon: Scale,
            title: 'Demo Data Labels',
            body: 'Starter illustrative entries are explicitly labeled as Demo Data and are not binding offers or financial advice.',
          },
          {
            icon: Tv,
            title: 'Authorized Sample Media',
            body: 'OTT preview playback uses authorized open/royalty-free sample video streams rather than unauthorized third-party content.',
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

      {/* Terms sections */}
      <article className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-6 sm:p-10 space-y-8 text-sm text-[#334155] dark:text-slate-300 leading-relaxed">
        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            1. Use of the Platform
          </h2>
          <p>
            By accessing or using {siteSettings.siteName}, you agree to use the service lawfully and solely for personal comparison, research, and entertainment discovery. You agree not to attempt unauthorized access to administrative consoles, bypass Firestore security rules, submit malicious or fraudulent enquiries, scrape data excessively, or interfere with platform availability.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            2. Accuracy, Demo Data &amp; Non-Advisory Disclaimer
          </h2>
          <p>
            Prices, telecom tariffs, broadband speeds, DTH packs, OTT subscription terms, credit card fees, and health insurance coverage change frequently. Listings marked <strong className="text-[#0F172A] dark:text-white">Demo Data</strong> are illustrative starter records.
          </p>
          <p>
            Nothing on {siteSettings.siteName} constitutes financial, banking, insurance, medical, or legal advice, nor does it constitute a binding offer from any brand or provider. Always verify final pricing, eligibility, telecom terms, bank MITC documents, and insurance policy brochures directly with the official provider before making a purchase or commitment.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            3. OTT Entertainment &amp; Media Content
          </h2>
          <p>
            Movies and web series previews displayed in the OTT Hub use authorized sample or royalty-free video streams for demonstration and discovery purposes. Do not attempt to redistribute or falsely claim ownership over media or artwork presented on the platform.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            4. Accounts &amp; Security
          </h2>
          <p>
            You are responsible for maintaining the confidentiality of your login credentials and for activities carried out through your account. Administrative privileges are strictly restricted to designated platform administrators. We reserve the right to suspend accounts that abuse the service or violate these terms.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            5. Trademarks &amp; Third-Party Links
          </h2>
          <p>
            Third-party product names, brand names, logos, and trademarks displayed in comparisons belong to their respective owners and are used solely to identify products, plans, and services for comparison. {siteSettings.siteName} does not claim endorsement by or affiliation with listed providers unless explicitly stated. External links are provided for convenience; we are not responsible for the content, availability, or policies of third-party sites.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            6. Changes, Availability &amp; Governing Law
          </h2>
          <p>
            Features, comparison categories, and terms may be updated as {siteSettings.siteName} evolves. The platform is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without uninterrupted-availability guarantees.
          </p>
          <div className="bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-xl p-4 space-y-1.5 text-xs sm:text-sm">
            <p className="inline-flex items-center gap-2 font-medium text-[#0F172A] dark:text-white">
              <FileText className="h-4 w-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
              <span>Support &amp; Notice Email: {siteSettings.supportEmail}</span>
            </p>
            <p className="text-[#64748B] dark:text-slate-400">
              Operator / Legal Entity: <span className="font-mono text-[#D97706] dark:text-amber-400">[Owner Confirmation Required]</span>
            </p>
            <p className="text-[#64748B] dark:text-slate-400">
              Governing Law &amp; Jurisdiction: <span className="font-mono text-[#D97706] dark:text-amber-400">[Owner Confirmation Required]</span>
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
            onClick={() => navigate('privacy')}
            className="text-sm font-medium text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
          >
            Read Privacy Policy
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
