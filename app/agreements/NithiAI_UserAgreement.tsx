"use client";

import React, { useState } from "react";

type SectionItem = { label?: string; description?: string; text?: string };

type Section = { id: number; title: string; content?: string; items?: SectionItem[] };

const sections: Section[] = [
  {
    id: 1,
    title: "Introduction & Identity",
    content:
      "This User Agreement is an agreement between you and Nithi AI, the provider of the Sri Lankan legal AI assistant. By using our services, you confirm that you have reached the age of majority in Sri Lanka or have obtained parental/guardian consent where required.",
  },
  {
    id: 2,
    title: "Account Security",
    content: "Your account is for your personal or authorized business use only. You are responsible for:",
    items: [
      { text: "Protecting your password and account access." },
      { text: "Immediately notifying Nithi AI of any unauthorized use." },
      { text: "Ensuring all information provided is accurate and stays updated." },
    ],
  },
  {
    id: 3,
    title: "Acceptable Use Policy",
    content: "You agree NOT to use the Nithi AI Service for any of the following:",
    items: [
      { label: "Illegal Activity", description: "Violating any laws of the Democratic Socialist Republic of Sri Lanka." },
      { label: "Misuse of AI", description: "Generating or distributing harmful, misleading, or defamatory legal information." },
      { label: "Scraping", description: "Automated harvesting of data or content from the platform." },
      { label: "Impersonation", description: "Representing Nithi AI responses as finalized legal documents or professional advice." },
    ],
  },
  {
    id: 4,
    title: "AI Limitations & User Responsibility",
    content:
      "Nithi AI uses advanced large language models trained on Sri Lankan legal data. However, AI can make mistakes. You acknowledge that:",
    items: [
      { text: "Responses may be incomplete or occasionally inaccurate." },
      { text: "The Service is a starting point for research, not a replacement for traditional legal research." },
      { text: "You are solely responsible for how you use the information provided." },
    ],
  },
  {
    id: 5,
    title: "Fees & Payments",
    content:
      "If you subscribe to a paid plan, you agree to pay the fees associated with that plan. All fees are non-refundable except as required by Sri Lankan consumer protection laws.",
  },
  {
    id: 6,
    title: "Privacy & Data Protection",
    content:
      "Your use of the Service is also governed by our Privacy Policy, which details how we handle your personal data in compliance with the PDPA of Sri Lanka.",
  },
  {
    id: 7,
    title: "Modification of Service",
    content:
      "We constantly improve Nithi AI. We may add or remove features, or temporarily suspend the Service for maintenance. We will provide reasonable notice for significant changes.",
  },
  {
    id: 8,
    title: "Dispute Resolution",
    content:
      "In the event of a dispute between you and Nithi AI, we encourage you to contact us first. Any formal legal proceedings shall be conducted exclusively in the courts of Colombo, Sri Lanka.",
  },
  {
    id: 9,
    title: "Contact Information",
    content: "For any issues regarding this User Agreement, please contact: legal@nithiai.lk",
  },
];

export const NithiAIUserAgreement: React.FC = () => {
  const [activeSection, setActiveSection] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-6 sm:px-8 font-serif">
      <div className="max-w-3xl mx-auto">
        <div className="inline-block text-[11px] font-mono tracking-[0.15em] uppercase text-emerald-600 dark:text-emerald-400 border border-emerald-600/30 dark:border-emerald-400/30 px-3 py-1 rounded-sm mb-6">
          Legal Document
        </div>
        
        <p className="text-[13px] font-mono tracking-[0.2em] uppercase text-emerald-600 dark:text-emerald-400 mb-2">Nithi AI</p>
        
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground mb-4 leading-[1.1]">
          User Agreement
        </h1>
        
        <p className="text-lg text-muted-foreground italic mb-2">
          Terms governing the relationship between you and Nithi AI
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
                ? "border-emerald-600 dark:border-emerald-400 bg-emerald-500/5" 
                : "border-transparent hover:border-emerald-600/30 dark:hover:border-emerald-400/30"
              }`}
              onMouseEnter={() => setActiveSection(s.id)}
              onMouseLeave={() => setActiveSection(null)}
            >
              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 opacity-70">
                  {s.id.toString().padStart(2, '0')}.
                </span>
                <h2 className="text-xl font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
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
                      {item.label && <span className="font-semibold text-foreground/80 group-hover:text-foreground">{item.label}: </span>}
                      {item.description || item.text}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>

        <div className="mt-16 pt-8 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-6 text-[13px] font-mono text-muted-foreground/60">
          <span className="text-emerald-600/80 dark:text-emerald-400/80 font-bold tracking-widest uppercase">Nithi AI</span>
          <span className="hover:text-foreground transition-colors cursor-pointer">
            legal@nithiai.lk · www.nithiai.lk
          </span>
        </div>
      </div>
    </div>
  );
};

export default NithiAIUserAgreement;
