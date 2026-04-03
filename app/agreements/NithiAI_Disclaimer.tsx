"use client";

import React, { useState } from "react";

const sections = [
  {
    id: 1,
    title: "General Disclaimer",
    content:
      'The information and services provided by Nithi AI through www.nithiai.lk are offered on an "as is" and "as available" basis. To the fullest extent permitted by applicable law, Nithi AI makes no representations or warranties of any kind, express or implied, regarding the accuracy, reliability, completeness, or fitness for a particular purpose of any information or functionality provided through the Service.',
  },
  {
    id: 2,
    title: "No Professional Advice",
    content:
      "Nothing contained within the Nithi AI Service constitutes legal, financial, medical, or any other form of professional advice. The content and tools available on the Service are intended for general informational purposes only. You should consult a qualified professional before making decisions based on any information obtained through the Service.",
  },
  {
    id: 3,
    title: "Accuracy of Information",
    content:
      "While we strive to keep information current and accurate, Nithi AI does not warrant that all content on the Service is free from errors or omissions. We reserve the right to update, modify, or remove content at any time without notice.",
  },
  {
    id: 4,
    title: "Third-Party Links & Content",
    content:
      "The Service may contain links to third-party websites or resources. Nithi AI does not control and is not responsible for the content, privacy practices, or accuracy of any third-party sites. The inclusion of any link does not imply endorsement by Nithi AI.",
  },
  {
    id: 5,
    title: "Service Availability",
    content:
      "Nithi AI does not guarantee that the Service will be uninterrupted, timely, secure, or error-free. We may suspend, withdraw, or restrict the availability of all or any part of the Service for business or operational reasons without prior notice.",
  },
  {
    id: 6,
    title: "Limitation of Liability",
    content:
      "To the maximum extent permitted by the laws of the Democratic Socialist Republic of Sri Lanka, Nithi AI and its directors, employees, and agents shall not be liable for any direct, indirect, incidental, consequential, or punitive loss or damage arising from your use of, or inability to use, the Service or any content therein.",
  },
  {
    id: 7,
    title: "Indemnification",
    content:
      "You agree to indemnify and hold harmless Nithi AI and its affiliates, officers, directors, and employees from any claims, damages, losses, or expenses (including legal fees) arising from your use of the Service, your violation of these terms, or your infringement of any third-party rights.",
  },
  {
    id: 8,
    title: "Governing Law",
    content:
      "This Disclaimer is governed by and shall be construed in accordance with the laws of the Democratic Socialist Republic of Sri Lanka. Any disputes arising under this Disclaimer shall be subject to the exclusive jurisdiction of the courts of Sri Lanka.",
  },
  {
    id: 9,
    title: "Contact",
    content: "If you have any questions regarding this Disclaimer, please contact us at: legal@nithiai.lk | www.nithiai.lk",
  },
];

export const Nithi AIDisclaimer: React.FC = () => {
  const [activeSection, setActiveSection] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-6 sm:px-8 font-serif">
      <div className="max-w-3xl mx-auto">
        <div className="inline-block text-[11px] font-mono tracking-[0.15em] uppercase text-amber-600 dark:text-amber-500 border border-amber-600/30 dark:border-amber-500/30 px-3 py-1 rounded-sm mb-6">
          Legal Document
        </div>
        
        <p className="text-[13px] font-mono tracking-[0.2em] uppercase text-amber-600 dark:text-amber-500 mb-2">Nithi AI</p>
        
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground mb-4 leading-[1.1]">
          Disclaimer
        </h1>
        
        <p className="text-lg text-muted-foreground italic mb-2">
          Important limitations regarding the Nithi AI Service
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
                ? "border-amber-600 dark:border-amber-500 bg-amber-500/5" 
                : "border-transparent hover:border-amber-600/30 dark:hover:border-amber-500/30"
              }`}
              onMouseEnter={() => setActiveSection(s.id)}
              onMouseLeave={() => setActiveSection(null)}
            >
              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-xs font-mono text-amber-600 dark:text-amber-500 opacity-70">
                  {s.id.toString().padStart(2, '0')}.
                </span>
                <h2 className="text-xl font-bold tracking-tight text-foreground group-hover:text-amber-600 dark:group-hover:text-amber-500 transition-colors">
                  {s.title}
                </h2>
              </div>
              <p className="text-base leading-relaxed text-muted-foreground group-hover:text-foreground transition-colors ml-7 sm:ml-9">
                {s.content}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-16 pt-8 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-6 text-[13px] font-mono text-muted-foreground/60">
          <span className="text-amber-600/80 dark:text-amber-500/80 font-bold tracking-widest uppercase">Nithi AI</span>
          <span className="hover:text-foreground transition-colors cursor-pointer">
            legal@nithiai.lk · www.nithiai.lk
          </span>
        </div>
      </div>
    </div>
  );
};

export default Nithi AIDisclaimer;
