"use client";

import React, { useState } from "react";

type SectionItem = string;

const sections = [
  {
    id: 1,
    title: "Acceptance of Terms",
    content:
      "By accessing or using the Nithi AI web application (the \"Service\"), you agree to be bound by these Terms of Service. If you do not agree to all of these terms, you are prohibited from using the Service. These terms constitute a legally binding agreement between you and Nithi AI regarding your use of the Service.",
  },
  {
    id: 2,
    title: "Description of Service",
    content:
      "Nithi AI is an AI-powered legal information platform designed to assist users in understanding Sri Lankan law, statutes, and legal procedures. The Service provides informational tools and content but does not provide legal advice (see Section 3).",
  },
  {
    id: 3,
    title: "No Legal Advice",
    content:
      "Nithi AI is NOT a law firm and does not provide legal advice or legal representation. The AI-generated responses are for informational purposes only. Use of the Service does not create an attorney-client relationship. Always consult a qualified attorney for legal matters.",
  },
  {
    id: 4,
    title: "User Obligations",
    content: "When using Nithi AI, you agree to:",
    items: [
      "Provide accurate registration information.",
      "Maintain the security of your account credentials.",
      "Use the Service only for lawful purposes in accordance with Sri Lankan law.",
      "Not attempt to circumvent service limitations or reverse-engineer the AI models.",
    ],
  },
  {
    id: 5,
    title: "Intellectual Property",
    content:
      "All content, logos, trademarks, and AI models associated with Nithi AI are the exclusive property of Nithi AI or its licensors. You are granted a limited, non-exclusive license to use the Service for personal or internal business informational purposes.",
  },
  {
    id: 6,
    title: "Termination",
    content:
      "We reserve the right to terminate or suspend your access to the Service immediately, without prior notice or liability, for any reason, including if you breach these Terms of Service.",
  },
  {
    id: 7,
    title: "Limitation of Liability",
    content:
      "To the fullest extent permitted by Sri Lankan law, Nithi AI shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of the Service.",
  },
  {
    id: 8,
    title: "Changes to Terms",
    content:
      "We reserve the right to modify these terms at any time. We will notify users of any significant changes. Your continued use of the Service after changes are posted constitutes your acceptance of the new terms.",
  },
  {
    id: 9,
    title: "Governing Law",
    content:
      "These Terms shall be governed by and construed in accordance with the laws of the Democratic Socialist Republic of Sri Lanka, without regard to its conflict of law provisions.",
  },
];

export const Nithi AITermsOfService: React.FC = () => {
  const [activeSection, setActiveSection] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-6 sm:px-8 font-serif">
      <div className="max-w-3xl mx-auto">
        <div className="inline-block text-[11px] font-mono tracking-[0.15em] uppercase text-indigo-600 dark:text-indigo-400 border border-indigo-600/30 dark:border-indigo-400/30 px-3 py-1 rounded-sm mb-6">
          Legal Document
        </div>
        
        <p className="text-[13px] font-mono tracking-[0.2em] uppercase text-indigo-600 dark:text-indigo-400 mb-2">Nithi AI</p>
        
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground mb-4 leading-[1.1]">
          Terms of Service
        </h1>
        
        <p className="text-lg text-muted-foreground italic mb-2">
          Rules and regulations for using the Nithi AI platform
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
                ? "border-indigo-600 dark:border-indigo-400 bg-indigo-500/5" 
                : "border-transparent hover:border-indigo-600/30 dark:hover:border-indigo-400/30"
              }`}
              onMouseEnter={() => setActiveSection(s.id)}
              onMouseLeave={() => setActiveSection(null)}
            >
              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400 opacity-70">
                  {s.id.toString().padStart(2, '0')}.
                </span>
                <h2 className="text-xl font-bold tracking-tight text-foreground group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  {s.title}
                </h2>
              </div>
              
              <p className="text-base leading-relaxed text-muted-foreground group-hover:text-foreground transition-colors ml-7 sm:ml-9 mb-4">
                {s.content}
              </p>

              {s.items && (
                <ul className="ml-7 sm:ml-12 space-y-2 list-disc list-outside text-muted-foreground">
                  {s.items.map((item, i) => (
                    <li key={i} className="text-[15px] leading-relaxed group-hover:text-foreground transition-colors">
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>

        <div className="mt-16 pt-8 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-6 text-[13px] font-mono text-muted-foreground/60">
          <span className="text-indigo-600/80 dark:text-indigo-400/80 font-bold tracking-widest uppercase">Nithi AI</span>
          <span className="hover:text-foreground transition-colors cursor-pointer">
            legal@nithiai.lk · www.nithiai.lk
          </span>
        </div>
      </div>
    </div>
  );
};

export default Nithi AITermsOfService;
