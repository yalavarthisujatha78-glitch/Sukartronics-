import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { COMPONENTS_CATALOG } from '../data/componentsCatalog';
import {
  ADSENSE_PUBLISHER_ID,
  ELECTRONICS_GUIDES,
  ElectronicsGuide,
  POLICY_LAST_UPDATED,
  PUBLISHER_CONTACT_EMAIL,
} from '../data/educationalContent';

export type WebpageSubPage =
  | { type: 'home' }
  | { type: 'about' }
  | { type: 'privacy' }
  | { type: 'terms' }
  | { type: 'contact' }
  | { type: 'guide'; slug: string };

interface LegalPagesViewProps {
  page: Exclude<WebpageSubPage, { type: 'home' }>;
  onNavigate: (page: WebpageSubPage) => void;
  onLaunchWorkbench: () => void;
  onLaunchWithTemplate: (presetId: string) => void;
  onLaunchWithComponent: (componentType: string) => void;
}

export const LegalPagesView: React.FC<LegalPagesViewProps> = ({
  page,
  onNavigate,
  onLaunchWorkbench,
  onLaunchWithTemplate,
  onLaunchWithComponent,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [inquiryTopic, setInquiryTopic] = useState('General Question');
  const [messageBody, setMessageBody] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [mailtoLaunched, setMailtoLaunched] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PUBLISHER_CONTACT_EMAIL);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const handleComposeMailto = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = senderName.trim();
    const trimmedEmail = senderEmail.trim();
    const trimmedMessage = messageBody.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setFormError('Please fill in your name, email address, and message before continuing.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    const subject = `[Sukartronics] ${inquiryTopic} — from ${trimmedName}`;
    const body = `Name: ${trimmedName}\nReply Email: ${trimmedEmail}\nTopic: ${inquiryTopic}\n\n${trimmedMessage}`;
    const mailtoUrl = `mailto:${PUBLISHER_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    setMailtoLaunched(true);
    window.location.href = mailtoUrl;
  };

  const renderBackLink = () => (
    <div className="mb-8">
      <button
        type="button"
        onClick={() => onNavigate({ type: 'home' })}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-amber-700 dark:hover:text-amber-400 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 shrink-0" />
        <span>Back to Sukartronics Home</span>
      </button>
    </div>
  );

  if (page.type === 'guide') {
    const guide: ElectronicsGuide =
      ELECTRONICS_GUIDES.find((g) => g.slug === page.slug) ?? ELECTRONICS_GUIDES[0];

    const otherGuides = ELECTRONICS_GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3);

    return (
      <article className="py-10 sm:py-14 max-w-3xl mx-auto">
        {renderBackLink()}

        <header className="space-y-4 pb-8 border-b border-zinc-200 dark:border-[#222936]">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
            <span className="text-amber-700 dark:text-amber-400">Guide {guide.number}</span>
            <span aria-hidden="true">·</span>
            <span>{guide.category}</span>
            <span aria-hidden="true">·</span>
            <span>{guide.readingTime}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-tight text-balance">
            {guide.title}
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {guide.summary}
          </p>
        </header>

        <div className="mt-8 rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-1.5">
            Key Engineering Takeaway
          </p>
          <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">
            {guide.keyTakeaway}
          </p>
        </div>

        <div className="mt-10 space-y-10">
          {guide.sections.map((section) => (
            <section key={section.heading} className="space-y-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                {section.heading}
              </h2>

              {section.paragraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}

              {section.formula && (
                <div className="rounded-lg border border-zinc-200 dark:border-[#263042] bg-zinc-100/80 dark:bg-[#10151E] px-4 py-3 font-mono text-xs sm:text-sm text-zinc-900 dark:text-amber-300 overflow-x-auto">
                  {section.formula}
                </div>
              )}

              {section.bullets && (
                <ul className="space-y-2 pl-5 list-disc text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {section.bullets.map((bullet, idx) => (
                    <li key={idx}>{bullet}</li>
                  ))}
                </ul>
              )}

              {section.table && (
                <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-[#222936]">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-zinc-100/80 dark:bg-[#131923] border-b border-zinc-200 dark:border-[#222936]">
                        {section.table.headers.map((header) => (
                          <th
                            key={header}
                            className="px-4 py-3 font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-[#222936] bg-[#FAF9F6] dark:bg-[#0E1218]">
                      {section.table.rows.map((row, rowIdx) => (
                        <tr key={rowIdx}>
                          {row.map((cell, cellIdx) => (
                            <td
                              key={cellIdx}
                              className={`px-4 py-2.5 text-zinc-700 dark:text-zinc-300 ${
                                cellIdx === 0 ? 'font-mono font-medium text-zinc-900 dark:text-zinc-100' : ''
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Try It Directly in Sukartronics Workbench */}
        <div className="mt-12 rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
              Practice this concept on a live circuit canvas
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              Open the Sukartronics workbench to wire components, test values, and inspect pin behavior.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {guide.relatedPresetId ? (
              <button
                type="button"
                onClick={() => onLaunchWithTemplate(guide.relatedPresetId!)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Open Related Template</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            ) : guide.relatedComponentType ? (
              <button
                type="button"
                onClick={() => onLaunchWithComponent(guide.relatedComponentType!)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Place Component in Workbench</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onLaunchWorkbench}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Open Workbench</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </div>

        {/* Continue Reading */}
        <div className="mt-12 pt-8 border-t border-zinc-200 dark:border-[#222936]">
          <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50 mb-4">
            More Electronics Guides
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {otherGuides.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => onNavigate({ type: 'guide', slug: item.slug })}
                className="text-left rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-4 hover:border-amber-500/60 transition-colors cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400">
                    {item.category}
                  </span>
                  <p className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50 leading-snug">
                    {item.title}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{item.readingTime}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </article>
    );
  }

  if (page.type === 'about') {
    return (
      <article className="py-10 sm:py-14 max-w-3xl mx-auto space-y-8">
        {renderBackLink()}

        <header className="space-y-3 pb-6 border-b border-zinc-200 dark:border-[#222936]">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">About Us</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            About Sukartronics
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            An accessible, browser-native electronics education hub, circuit drafting workspace, and microcontroller simulation workbench built for students, makers, and hardware engineers.
          </p>
        </header>

        <section className="space-y-4 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            Our Mission
          </h2>
          <p>
            Learning electronics and embedded firmware often stalls before the first LED blinks because desktop CAD tools are heavy to install, hardware kits can be expensive, and datasheets are scattered across dozens of PDFs. Sukartronics bridges that gap by pairing original, plain-language electronics reference guides with an interactive browser workbench that requires no sign-up or installation.
          </p>
          <p>
            Whether you are learning how solderless breadboard contact strips connect for the first time, calculating NE555 astable frequencies, expanding GPIO pins with a 74HC595 shift register, or compiling Arduino C++ into Intel HEX firmware, Sukartronics lets you read the theory and test the circuit in the same place.
          </p>
        </section>

        <section className="space-y-4 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            What Sukartronics Offers
          </h2>
          <ul className="space-y-2.5 pl-5 list-disc">
            <li>
              <strong className="text-zinc-950 dark:text-zinc-100">
                {COMPONENTS_CATALOG.length.toLocaleString()}+ Electronic Components &amp; ICs:
              </strong>{' '}
              Microcontroller development boards (Arduino, ESP32, STM32, RP2040), 74HC/CD4000 logic ICs, analog timers, op-amps, power MOSFETs, sensors, displays, and editable passive values.
            </li>
            <li>
              <strong className="text-zinc-950 dark:text-zinc-100">
                Interactive Solderless Breadboards:
              </strong>{' '}
              170-tie, 400-tie, and 830-tie breadboards with automatic 2.54 mm socket snapping and live internal copper strip highlighting.
            </li>
            <li>
              <strong className="text-zinc-950 dark:text-zinc-100">
                Real-Time C++ Simulation &amp; Intel HEX Export:
              </strong>{' '}
              Write Arduino sketches, inspect Serial Monitor telemetry, verify syntax and memory budgets, and download portable JSON backups or standard Intel .hex firmware images.
            </li>
            <li>
              <strong className="text-zinc-950 dark:text-zinc-100">
                Original Technical Guides:
              </strong>{' '}
              Practical hardware tutorials featuring verified engineering formulas, pinout reference tables, and circuit safety habits.
            </li>
          </ul>
        </section>

        <section className="space-y-4 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            Editorial Standards &amp; Privacy-First Architecture
          </h2>
          <p>
            Every electronics guide published on Sukartronics is written to prioritize practical engineering accuracy, component safety, and clear mathematical derivations. All user circuit projects and sketches are stored locally inside your own web browser so you retain full ownership of your work without creating an account.
          </p>
          <p>
            Have feedback, a part request, or a technical correction? Visit our{' '}
            <button
              type="button"
              onClick={() => onNavigate({ type: 'contact' })}
              className="text-amber-700 dark:text-amber-400 underline underline-offset-4 cursor-pointer"
            >
              Contact page
            </button>{' '}
            or email us directly at{' '}
            <a
              href={`mailto:${PUBLISHER_CONTACT_EMAIL}`}
              className="text-amber-700 dark:text-amber-400 underline underline-offset-4"
            >
              {PUBLISHER_CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
      </article>
    );
  }

  if (page.type === 'privacy') {
    return (
      <article className="py-10 sm:py-14 max-w-3xl mx-auto space-y-8">
        {renderBackLink()}

        <header className="space-y-3 pb-6 border-b border-zinc-200 dark:border-[#222936]">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Last Updated: {POLICY_LAST_UPDATED}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Privacy Policy
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            This Privacy Policy explains how Sukartronics handles information when you visit our website, read our electronics guides, or use the circuit simulation workbench.
          </p>
        </header>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            1. Information We Collect &amp; Local Browser Storage
          </h2>
          <p>
            Sukartronics does not require user registration, accounts, or logins. When you create schematics, write Arduino C++ code, choose light or dark mode, or dismiss our cookie notice, that data is saved strictly on your own device using your browser’s local storage (<code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-[#171D28]">localStorage</code>). We do not upload your saved circuits to a remote database.
          </p>
          <p>
            If you choose to contact us via email at{' '}
            <a
              href={`mailto:${PUBLISHER_CONTACT_EMAIL}`}
              className="text-amber-700 dark:text-amber-400 underline underline-offset-4"
            >
              {PUBLISHER_CONTACT_EMAIL}
            </a>
            , we use your email address and message solely to respond to your inquiry or support request.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            2. Google AdSense &amp; Third-Party Advertising Cookies
          </h2>
          <p>
            To keep Sukartronics free for students and makers, we display advertisements served by{' '}
            <strong className="text-zinc-950 dark:text-zinc-100">Google AdSense</strong> (Publisher ID:{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-[#171D28]">
              {ADSENSE_PUBLISHER_ID}
            </code>
            ).
          </p>
          <ul className="space-y-2 pl-5 list-disc">
            <li>
              Third-party vendors, including Google, use cookies to serve ads based on a visitor’s prior visits to Sukartronics or other websites on the internet.
            </li>
            <li>
              Google’s use of advertising cookies enables it and its partners to serve ads to our visitors based on their visit to this site and/or other sites on the internet.
            </li>
            <li>
              Visitors may opt out of personalized advertising at any time by visiting{' '}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 underline underline-offset-4"
              >
                <span>Google Ads Settings</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              . You can also opt out of a third-party vendor’s use of cookies for personalized advertising by visiting{' '}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 underline underline-offset-4"
              >
                <span>www.aboutads.info</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              .
            </li>
            <li>
              To learn more about how Google uses data when you visit partner sites, please review{' '}
              <a
                href="https://policies.google.com/technologies/partner-sites"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 underline underline-offset-4"
              >
                <span>How Google uses information from sites or apps that use our services</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              .
            </li>
          </ul>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            3. Server Logs &amp; Security
          </h2>
          <p>
            Like most standard websites, our hosting infrastructure automatically records basic technical request logs (such as anonymized IP address, browser type, referring page, and timestamps) to maintain uptime, prevent abuse, and diagnose technical errors. These logs are not linked to personally identifiable profiles.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            4. Managing Cookies &amp; Your Privacy Rights (GDPR / CCPA)
          </h2>
          <p>
            You can clear or block cookies and local storage at any time through your web browser settings. Clearing local storage will remove locally saved circuit projects unless you export them as JSON files first.
          </p>
          <p>
            Visitors in the European Economic Area (EEA), the United Kingdom, and California have the right to request access to, correction of, or deletion of personal data we may hold (such as correspondence sent by email), and the right to opt out of personalized advertising as described above.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            5. Children’s Privacy
          </h2>
          <p>
            Sukartronics is an educational electronics platform suitable for general audiences. We do not knowingly collect personal contact information from children under 13 years of age. If you believe a child has emailed us personal information, please contact us and we will promptly delete it.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            6. Changes &amp; Contact Information
          </h2>
          <p>
            We may update this Privacy Policy periodically to reflect regulatory updates or site improvements. Any revisions will be posted on this page with an updated revision date. For privacy questions, contact the Sukartronics publisher at{' '}
            <a
              href={`mailto:${PUBLISHER_CONTACT_EMAIL}`}
              className="text-amber-700 dark:text-amber-400 underline underline-offset-4"
            >
              {PUBLISHER_CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
      </article>
    );
  }

  if (page.type === 'terms') {
    return (
      <article className="py-10 sm:py-14 max-w-3xl mx-auto space-y-8">
        {renderBackLink()}

        <header className="space-y-3 pb-6 border-b border-zinc-200 dark:border-[#222936]">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
            Last Updated: {POLICY_LAST_UPDATED}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Terms of Service &amp; Engineering Disclaimer
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            By accessing Sukartronics, its technical documentation, or its browser-based circuit workbench, you agree to the following terms and engineering safety notices.
          </p>
        </header>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            1. Educational &amp; Simulation-Only Engineering Disclaimer
          </h2>
          <p>
            Sukartronics is provided strictly as an educational learning aid and prototyping workspace. Simulated voltage levels, logic states, timing intervals, and memory estimates are simplified software models and do not capture every real-world parasitic effect, thermal limit, or component tolerance.
          </p>
          <p>
            Before powering any physical electronic circuit or flashing compiled firmware to hardware, you are solely responsible for verifying pinouts, maximum voltage/current ratings, power dissipation, polarity, and safety compliance against the official manufacturer datasheets. Never use Sukartronics simulations to validate mains-voltage, medical, automotive, or life-safety equipment.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            2. Ownership of User Projects &amp; Site Content
          </h2>
          <p>
            You retain full ownership of all circuits, JSON exports, C++ code, and compiled HEX files you author inside Sukartronics. All original website design, educational guides, component artwork, and application code remain the intellectual property of Sukartronics and may not be scraped, republished wholesale, or redistributed as a competing service without prior written permission.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            3. Acceptable Use
          </h2>
          <p>
            You agree to use Sukartronics lawfully and not to attempt unauthorized automated scraping, denial-of-service traffic, malicious script injection, or interference with advertising or site infrastructure.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            4. Limitation of Liability
          </h2>
          <p>
            Sukartronics is provided on an “as is” and “as available” basis without warranties of any kind. Because user projects are stored in your local browser storage, we recommend exporting JSON backups of important work. Sukartronics is not liable for data loss, damaged physical hardware, or indirect damages arising from use of the site.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            5. Contact
          </h2>
          <p>
            Questions regarding these Terms of Service can be directed to{' '}
            <a
              href={`mailto:${PUBLISHER_CONTACT_EMAIL}`}
              className="text-amber-700 dark:text-amber-400 underline underline-offset-4"
            >
              {PUBLISHER_CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
      </article>
    );
  }

  // page.type === 'contact'
  return (
    <article className="py-10 sm:py-14 max-w-3xl mx-auto space-y-8">
      {renderBackLink()}

      <header className="space-y-3 pb-6 border-b border-zinc-200 dark:border-[#222936]">
        <p className="text-xs font-medium text-amber-700 dark:text-amber-400">Support &amp; Inquiries</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          Contact Sukartronics
        </h1>
        <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Reach out for bug reports, electronic component requests, classroom feedback, technical guide corrections, or privacy inquiries.
        </p>
      </header>

      {/* Direct Email Card */}
      <div className="rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Official Publisher &amp; Support Email
            </p>
            <a
              href={`mailto:${PUBLISHER_CONTACT_EMAIL}`}
              className="font-mono text-sm sm:text-base font-semibold text-zinc-950 dark:text-zinc-50 hover:text-amber-600 dark:hover:text-amber-400 transition-colors break-all"
            >
              {PUBLISHER_CONTACT_EMAIL}
            </a>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              We typically respond to technical and policy inquiries within 2–3 business days.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyEmail}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-[#2A3445] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#1A212E] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          {copiedEmail ? (
            <>
              <Check className="w-3.5 h-3.5 text-teal-500" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Email</span>
            </>
          )}
        </button>
      </div>

      {/* Validated Mailto Composer */}
      <form
        onSubmit={handleComposeMailto}
        noValidate
        className="rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 space-y-5"
      >
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
            Compose an Email Inquiry
          </h2>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Fill in the details below to open a pre-addressed message in your default email client.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Your Name</span>
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="e.g. Arjun Kumar"
              required
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#0B0E13] border border-zinc-300 dark:border-[#273040] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-amber-500"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Your Email</span>
            <input
              type="email"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#0B0E13] border border-zinc-300 dark:border-[#273040] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-amber-500"
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Topic</span>
          <select
            value={inquiryTopic}
            onChange={(e) => setInquiryTopic(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#0B0E13] border border-zinc-300 dark:border-[#273040] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
          >
            <option value="General Question">General Question</option>
            <option value="Component or IC Request">Component or IC Request</option>
            <option value="Bug Report or Simulation Issue">Bug Report or Simulation Issue</option>
            <option value="Technical Guide Feedback">Technical Guide Feedback</option>
            <option value="Privacy or Policy Inquiry">Privacy or Policy Inquiry</option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Message</span>
          <textarea
            rows={5}
            value={messageBody}
            onChange={(e) => setMessageBody(e.target.value)}
            placeholder="Describe your circuit question, suggested component, or inquiry..."
            required
            className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#0B0E13] border border-zinc-300 dark:border-[#273040] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-amber-500 resize-y"
          />
        </label>

        {formError && (
          <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {formError}
          </p>
        )}

        {mailtoLaunched && !formError && (
          <p role="status" className="text-xs font-medium text-teal-700 dark:text-teal-400">
            Your email app has been opened with a pre-filled message to {PUBLISHER_CONTACT_EMAIL}. If it did not open automatically, copy the email address above and send your message directly.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Review our{' '}
            <button
              type="button"
              onClick={() => onNavigate({ type: 'privacy' })}
              className="underline underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
            >
              Privacy Policy
            </button>{' '}
            for how correspondence is handled.
          </p>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Open in Email Client</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </form>
    </article>
  );
};
