"use client";

import React, { useState } from "react";

type SectionItem = { label: string; description?: string };

type Section = {
  id: number;
  title: string;
  content?: string;
  items?: SectionItem[];
};

const sections: Section[] = [
  {
    id: 1,
    title: "Introduction",
    content:
      'Nithi AI ("we", "us", or "our") is committed to protecting your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your data when you use our web application (the "Service"), in compliance with the Personal Data Protection Act of Sri Lanka and other applicable data protection regulations.',
  },
  {
    id: 2,
    title: "Information We Collect",
    content: "We may collect the following categories of personal information:",
    items: [
      { label: "Account Information", description: "Name, email address, and password when you register." },
      { label: "Profile Data", description: "Any additional information you voluntarily provide in your profile." },
      { label: "Usage Data", description: "Log data including IP address, browser type, pages visited, and timestamps." },
      { label: "Device Information", description: "Hardware model, operating system, and unique device identifiers." },
      { label: "Cookies & Tracking", description: "Session cookies necessary for the Service to function (see Section 6)." },
    ],
  },
  {
    id: 3,
    title: "How We Use Your Information",
    content: "We use the information we collect to:",
    items: [
      { label: "Create and manage your user account." },
      { label: "Provide, operate, and improve the Service." },
      { label: "Send transactional emails such as password resets and account notifications." },
      { label: "Detect, prevent, and respond to fraud or security incidents." },
      { label: "Comply with legal obligations under Sri Lankan law." },
    ],
  },
  {
    id: 4,
    title: "Legal Basis for Processing",
    content:
      "We process your personal data on the following legal grounds: (a) Performance of a contract — to deliver the Service you have signed up for; (b) Legitimate interests — to improve and secure the Service; (c) Legal obligation — to comply with applicable laws.",
  },
  {
    id: 5,
    title: "Data Sharing & Disclosure",
    content: "We do not sell your personal information. We may share data with:",
    items: [
      { label: "Service Providers", description: "Trusted third-party vendors who assist in operating the Service (e.g., cloud hosting, email delivery), bound by confidentiality agreements." },
      { label: "Legal Authorities", description: "When required by Sri Lankan law, court order, or governmental authority." },
      { label: "Business Transfers", description: "In connection with a merger, acquisition, or sale of assets, with prior notice to you." },
    ],
  },
  {
    id: 6,
    title: "Cookies",
    content:
      "We use essential session cookies required for login and security. We do not use third-party advertising cookies. You can control cookie settings through your browser; however, disabling essential cookies may affect the functionality of the Service.",
  },
  {
    id: 7,
    title: "Data Retention",
    content:
      "We retain your personal data for as long as your account is active or as necessary to provide the Service and comply with legal obligations. You may request deletion of your account and associated data by contacting us at legal@nithiai.lk.",
  },
  {
    id: 8,
    title: "Data Security",
    content:
      "We implement industry-standard technical and organisational measures to protect your personal data against unauthorised access, disclosure, or destruction, including encrypted data storage and secure HTTPS connections.",
  },
  {
    id: 9,
    title: "Your Rights",
    content: "Subject to Sri Lankan law, you have the right to:",
    items: [
      { label: "Access the personal data we hold about you." },
      { label: "Request correction of inaccurate data." },
      { label: "Request deletion of your personal data." },
      { label: "Object to or restrict certain types of processing." },
    ],
  },
  {
    id: 10,
    title: "International Transfers",
    content:
      "If your data is transferred to or stored in countries outside Sri Lanka, we will ensure adequate safeguards are in place in accordance with applicable data protection laws.",
  },
  {
    id: 11,
    title: "Changes to This Policy",
    content:
      "We may update this Privacy Policy from time to time. We will notify you of significant changes via email or a notice on the Service. The date at the top of this policy indicates when it was last revised.",
  },
  {
    id: 12,
    title: "Contact Us",
    content: "Data Controller: Nithi AI | Email: legal@nithiai.lk | Website: www.nithiai.lk",
  },
];

export const Nithi AIPrivacyPolicy: React.FC = () => {
  const [activeSection, setActiveSection] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-6 sm:px-8 font-serif">
      <div className="max-w-3xl mx-auto">
        <div className="inline-block text-[11px] font-mono tracking-[0.15em] uppercase text-blue-600 dark:text-blue-400 border border-blue-600/30 dark:border-blue-400/30 px-3 py-1 rounded-sm mb-6">
          Legal Document
        </div>
        
        <p className="text-[13px] font-mono tracking-[0.2em] uppercase text-blue-600 dark:text-blue-400 mb-2">Nithi AI</p>
        
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground mb-4 leading-[1.1]">
          Privacy Policy
        </h1>
        
        <p className="text-lg text-muted-foreground italic mb-2">
          How Nithi AI collects, uses, and protects your data
        </p>
        
        <p className="text-xs font-mono text-muted-foreground/60 mb-10">
          Effective Date: March 31, 2026
        </p>
        
        <hr className="border-border mb-10" />

        <div className="space-y-8">
          {sections.map((s) => (
            <div
              key={s.id}
              className={`group border-l-2 pl-6 transition-all duration-200 cursor-default ${
                activeSection === s.id 
                ? "border-blue-600 dark:border-blue-400 bg-blue-500/5" 
                : "border-transparent hover:border-blue-600/30 dark:hover:border-blue-400/30"
              }`}
              onMouseEnter={() => setActiveSection(s.id)}
              onMouseLeave={() => setActiveSection(null)}
            >
              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-xs font-mono text-blue-600 dark:text-blue-400 opacity-70">
                  {s.id.toString().padStart(2, '0')}.
                </span>
                <h2 className="text-xl font-bold tracking-tight text-foreground group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {s.title}
                </h2>
              </div>
              
              {s.content && (
                <p className="text-base leading-relaxed text-muted-foreground group-hover:text-foreground transition-colors ml-7 sm:ml-9 mb-4">
                  {s.content}
                </p>
              )}

              {s.items && (
                <ul className="ml-7 sm:ml-12 space-y-2 list-disc list-outside text-muted-foreground">
                  {s.items.map((item, i) => (
                    <li key={i} className="text-[15px] leading-relaxed group-hover:text-foreground transition-colors">
                      {item.description ? (
                        <>
                          <span className="font-semibold text-foreground/80 group-hover:text-foreground">{item.label}:</span> {item.description}
                        </>
                      ) : (
                        item.label
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>

        <div className="mt-16 pt-8 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-6 text-[13px] font-mono text-muted-foreground/60">
          <span className="text-blue-600/80 dark:text-blue-400/80 font-bold tracking-widest uppercase">Nithi AI</span>
          <span className="hover:text-foreground transition-colors cursor-pointer">
            legal@nithiai.lk · www.nithiai.lk
          </span>
        </div>
      </div>
    </div>
  );
};

export default Nithi AIPrivacyPolicy;
