import React from 'react';
import { ShieldCheck, Database, Scale, Film, ArrowRight } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { Breadcrumbs, RevealOnScroll } from '../components/MotionPrimitives';

export const AboutPage: React.FC = () => {
  const { navigate } = usePlatform();

  const pillars = [
    {
      icon: Scale,
      title: 'Transparent Comparison Criteria',
      desc: 'Every category defines its own specification schema. Lowest-price highlights and value indicators are computed from visible data, never hidden sponsorships.',
    },
    {
      icon: ShieldCheck,
      title: 'Honest Data Labeling',
      desc: 'Illustrative starter records carry an explicit Demo Data label. Verified records track source name, URL, applicable location, and last-verified date.',
    },
    {
      icon: Database,
      title: 'Free-Tier Cloud Architecture',
      desc: 'Powered by Firebase Cloud Firestore and Firebase Authentication on the free Starter Tier with strict per-user privacy isolation and role-based admin rules.',
    },
    {
      icon: Film,
      title: 'Authorized Media Only',
      desc: 'OTT previews stream royalty-free authorized sample videos. No third-party platform scraping or DRM bypass is performed.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'About Us' },
        ]}
      />

      <div>
        <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 mb-1.5">
          About MyPlatform
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-white tracking-tight">
          One Platform. Everything Compared.
        </h1>
        <p className="text-base text-[#64748B] dark:text-slate-400 mt-3 leading-relaxed">
          MyPlatform brings together a structured 12-category comparison engine and an authorized OTT entertainment discovery hub for Indian consumers in one calm, transparent workspace.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {pillars.map((pillar, idx) => {
          const Icon = pillar.icon;
          return (
            <RevealOnScroll key={pillar.title} delayMs={idx * 60}>
              <div className="h-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 shadow-xs hover:border-[#2563EB]/40 dark:hover:border-blue-500/40 transition-colors">
                <div className="h-10 w-10 rounded-lg bg-[#DBEAFE] dark:bg-blue-900/40 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
                  {pillar.title}
                </h2>
                <p className="text-sm text-[#64748B] dark:text-slate-400 mt-2 leading-relaxed">
                  {pillar.desc}
                </p>
              </div>
            </RevealOnScroll>
          );
        })}
      </div>

      <RevealOnScroll delayMs={120}>
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div>
            <h2 className="text-lg font-semibold text-[#0F172A] dark:text-white">
              Questions or corrections?
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
              Submit a data correction, partnership request, or demo feedback message directly to our team.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer"
          >
            <span>Contact Us</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </RevealOnScroll>
    </div>
  );
};
