import React, { useState } from 'react';
import { CheckCircle2, Mail, ShieldCheck, Send } from 'lucide-react';
import { enquirySchema } from '../lib/validation';
import { submitEnquiry } from '../services/firestoreService';
import { getFriendlyErrorMessage } from '../lib/firestoreErrors';
import { usePlatform } from '../context/PlatformContext';
import { Breadcrumbs } from '../components/MotionPrimitives';

export const ContactPage: React.FC = () => {
  const { siteSettings, navigate } = usePlatform();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Data Correction');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = enquirySchema.safeParse({ name, email, topic, message });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your input.');
      return;
    }
    setBusy(true);
    try {
      const id = await submitEnquiry(parsed.data);
      setSubmittedId(id);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'Contact Us' },
        ]}
      />

      <div>
        <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 mb-1.5">
          Contact Us
        </p>
        <h1 className="text-3xl font-bold text-[#0F172A] dark:text-white tracking-tight">
          Get in touch
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-2 leading-relaxed">
          Messages are stored securely in Cloud Firestore for review inside the Admin Dashboard.
        </p>
        <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-[#64748B] dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-[#2563EB] dark:text-blue-400" />
            <span>{siteSettings.supportEmail}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A] dark:text-emerald-400" />
            <span>Validated & stored in Firestore</span>
          </span>
        </div>
      </div>

      {submittedId ? (
        <div className="bg-white dark:bg-slate-900 border border-[#BBF7D0] dark:border-emerald-800/70 rounded-xl p-8 text-center space-y-3 shadow-xs animate-modal-in">
          <CheckCircle2 className="h-10 w-10 text-[#16A34A] dark:text-emerald-400 mx-auto" />
          <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">Enquiry received</h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Your message has been saved securely. Reference ID:{' '}
            <span className="font-mono text-[#0F172A] dark:text-slate-200">{submittedId}</span>
          </p>
          <button
            type="button"
            onClick={() => setSubmittedId('')}
            className="mt-2 px-4 py-2 text-sm font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
          >
            Send another message
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5 shadow-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                Full name
              </label>
              <input
                id="contact-name"
                type="text"
                autoComplete="name"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-400 border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB] dark:focus:border-blue-500"
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                Email address
              </label>
              <input
                id="contact-email"
                type="email"
                autoComplete="email"
                required
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-400 border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB] dark:focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="contact-topic" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
              Topic
            </label>
            <select
              id="contact-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB] dark:focus:border-blue-500"
            >
              <option value="Data Correction">Data Correction / Verification</option>
              <option value="Submit Listing">Submit Official Listing</option>
              <option value="Business Demo">Business / Enterprise Demo</option>
              <option value="Partnership">Provider Partnership</option>
              <option value="OTT Feedback">OTT Feedback</option>
              <option value="Technical Support">Technical Support</option>
            </select>
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
              Message
            </label>
            <textarea
              id="contact-message"
              required
              maxLength={1500}
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share details of your enquiry or data correction..."
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-400 border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB] dark:focus:border-blue-500"
            />
          </div>

          {error && (
            <p className="text-xs text-[#DC2626] dark:text-red-400 bg-[#FEF2F2] dark:bg-red-950/40 border border-[#FECACA] dark:border-red-900 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="group inline-flex items-center gap-2 px-6 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg mp-btn-press shadow-xs cursor-pointer disabled:opacity-60"
          >
            <Send className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            <span>{busy ? 'Submitting...' : 'Submit Enquiry'}</span>
          </button>
        </form>
      )}
    </div>
  );
};
