import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Scale,
  BookOpen,
  Shield,
  Gavel,
  MessageSquare,
  CheckCircle,
  ChevronRight,
  Users,
  FileText,
  Lock,
  Zap,
  Globe,
  Star,
} from "lucide-react";
import { Faq1 } from "@/components/faq1";
import { Footer2 } from "@/components/footer2";

const legalAreas = [
  { 
    icon: "🏛️", 
    title: "Constitutional Law", 
    desc: "Fundamental rights, state powers, and constitutional provisions" 
  },
  { 
    icon: "📜", 
    title: "Roman-Dutch Law", 
    desc: "Foundational common law covering property, contracts, and civil rights" 
  },
  { 
    icon: "📂", 
    title: "Civil Procedure Code", 
    desc: "Rules and processes governing civil court litigation and dispute resolution" 
  },
  { 
    icon: "🚨", 
    title: "Code of Criminal Procedure", 
    desc: "Legal procedures for criminal investigations, arrests, bail, and trials" 
  },
  { 
    icon: "🔎", 
    title: "Evidence", 
    desc: "Rules governing the admissibility of facts, witness testimony, and legal proof" 
  },
  { 
    icon: "⛰️", 
    title: "Kandyan Law", 
    desc: "Customary personal laws of Kandyan Sinhalese on marriage, property & succession" 
  },
  { 
    icon: "🤝", 
    title: "Marriage and Divorce (Muslim)", 
    desc: "Legal framework for Muslim personal law, Quazi courts, and family matters" 
  },
  { 
    icon: "⚖️", 
    title: "Penal Code", 
    desc: "Statutory definitions of criminal offences, liabilities, and punishments" 
  },
  { 
    icon: "🌴", 
    title: "The Tesawalamai", 
    desc: "Customary laws of Jaffna inhabitants regarding property, succession, and obligations" 
  }
];

const steps = [
  {
    step: "01",
    title: "Ask Your Question",
    desc: "Type your legal question in plain Sinhala or English. No legal jargon required.",
    icon: MessageSquare,
  },
  {
    step: "02",
    title: "AI Analyses Sri Lankan Law",
    desc: "LexLK searches through Sri Lankan statutes, case law and legal precedents in real time.",
    icon: BookOpen,
  },
  {
    step: "03",
    title: "Get Clear Answers",
    desc: "Receive accurate, sourced legal information with citations to relevant Acts and sections.",
    icon: CheckCircle,
  },
];

const features = [
  {
    icon: Gavel,
    title: "Grounded in Sri Lankan Statutes",
    desc: "Answers are sourced directly from Acts of Parliament, gazette notifications, and Supreme Court rulings.",
    color: "amber",
  },
  {
    icon: Zap,
    title: "Instant Responses",
    desc: "Stop waiting days for a lawyer's response on basic legal questions. Get answers in seconds.",
    color: "orange",
  },
  // {
  //   icon: Globe,
  //   title: "Bilingual Support",
  //   desc: "Ask questions in Sinhala or English. LexLK understands and responds in your preferred language.",
  //   color: "yellow",
  // },
  {
    icon: Lock,
    title: "Private & Secure",
    desc: "Your conversations are encrypted and never shared. Your legal queries stay completely confidential.",
    color: "amber",
  },
  {
    icon: FileText,
    title: "Cited Sources",
    desc: "Every answer references the specific Act, Section, or case so you can verify and share the information.",
    color: "orange",
  },
  {
    icon: Users,
    title: "For Everyone",
    desc: "Whether you're a citizen, student, business owner or legal professional — LexLK speaks your language.",
    color: "yellow",
  },
];

const testimonials = [
  {
    quote: "I needed to understand my rights as a tenant being evicted. LexLK gave me a clear breakdown of the Rent Act provisions within seconds.",
    name: "Priya S.",
    role: "Colombo, IT Professional",
    initials: "PS",
  },
  {
    quote: "As a small business owner, I use LexLK to quickly check contract clauses and understand my obligations before signing agreements.",
    name: "Ranjith F.",
    role: "Kandy, Entrepreneur",
    initials: "RF",
  },
  {
    quote: "We recommend LexLK to first-year law students to quickly look up case summaries and relevant statutory provisions.",
    name: "Dr. Nimali W.",
    role: "Lecturer, Faculty of Law",
    initials: "NW",
  },
];

const stats = [
  { value: "500+", label: "Sri Lankan Acts & Statutes" },
  { value: "10K+", label: "Legal Questions Answered" },
  { value: "98%", label: "Accuracy Rate" },
  { value: "< 5s", label: "Average Response Time" },
];

export default function HomePage() {
  return (
    <main className="flex-1 overflow-hidden">

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section className="relative py-28 sm:py-36 overflow-hidden bg-gradient-to-br from-background via-background to-amber-50/40 dark:to-amber-950/10">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-amber-500/5 blur-3xl translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-orange-500/5 blur-3xl -translate-x-1/2 translate-y-1/2" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-400 text-xs font-semibold mb-8 shadow-sm">
            <Scale className="size-3.5" />
            AI-Powered Sri Lankan Legal Assistant
            <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-500/20 text-[10px] font-bold">BETA</span>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-foreground tracking-tight leading-[1.08]">
            Sri Lankan Law,
            <span className="block mt-2 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 bg-clip-text text-transparent">
              Explained Instantly
            </span>
          </h1>

          <p className="mt-7 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            LexLK is your AI legal companion trained on Sri Lankan statutes, case law, and legal procedures.
            Ask any question — get clear, accurate answers in seconds.
          </p>

          {/* Trust signals */}
          <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {["Trained on Sri Lankan Law", "Free to Start", "Bilingual (EN / SI)"].map((item) => (
              <span key={item} className="flex items-center gap-1.5">
                <CheckCircle className="size-4 text-amber-500" />
                {item}
              </span>
            ))}
          </div>

          {/* CTAs */}
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/chat">
              <Button
                size="lg"
                className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold text-base rounded-full px-9 gap-2 shadow-lg shadow-amber-500/25 transition-all hover:shadow-amber-500/40 hover:scale-[1.02]"
              >
                Ask a Legal Question
                <ArrowRight className="size-5" />
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button
                size="lg"
                variant="outline"
                className="text-base rounded-full px-8 border-border text-foreground hover:bg-muted gap-2"
              >
                See How It Works
                <ChevronRight className="size-4" />
              </Button>
            </a>
          </div>

          {/* Stats strip */}
          {/* <div className="mt-20 grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-3xl mx-auto">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-2xl sm:text-3xl font-extrabold text-foreground">{s.value}</div>
                <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
              </div>
            ))}
          </div> */}
        </div>
      </section>

      {/* ── HOW IT WORKS ──────────────────────────────────────────────────── */}
      <section id="how-it-works" className="py-24 bg-muted/50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">Simple Process</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-foreground">How LexLK Works</h2>
            <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
              Getting legal clarity on Sri Lankan law has never been easier.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-8">
            {steps.map((s, i) => (
              <div key={s.step} className="relative">
                {i < steps.length - 1 && (
                  <div className="hidden sm:block absolute top-10 left-[calc(50%+3rem)] w-[calc(100%-6rem)] h-px bg-gradient-to-r from-amber-500/40 to-amber-500/10" />
                )}
                <div className="flex flex-col items-center text-center">
                  <div className="relative mb-5">
                    <div className="size-20 rounded-2xl bg-background border-2 border-amber-500/30 flex items-center justify-center shadow-md">
                      <s.icon className="size-8 text-amber-500" />
                    </div>
                    <div className="absolute -top-2 -right-2 size-6 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {s.step}
                    </div>
                  </div>
                  <h3 className="font-bold text-lg text-foreground mb-2">{s.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link href="/chat">
              <Button className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold rounded-full px-8 gap-2 shadow-md">
                Try It Free <ArrowRight className="size-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── FEATURES ──────────────────────────────────────────────────────── */}
      <section className="py-24 bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">Why LexLK</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-foreground">Built for Sri Lankan Legal Needs</h2>
            <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
              Unlike generic AI tools, LexLK is purpose-built on Sri Lankan law.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div
                key={f.title}
                className="group rounded-2xl border border-border bg-card p-6 hover:border-amber-500/40 hover:shadow-lg hover:shadow-amber-500/5 transition-all duration-300"
              >
                <div className="size-12 rounded-xl bg-amber-500/10 flex items-center justify-center mb-5 group-hover:bg-amber-500/20 transition-colors">
                  <f.icon className="size-6 text-amber-500" />
                </div>
                <h3 className="font-bold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── LEGAL AREAS ───────────────────────────────────────────────────── */}
      <section className="py-24 bg-muted/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">Coverage</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-foreground">Areas of Sri Lankan Law</h2>
            <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
              LexLK covers a wide range of legal topics relevant to everyday Sri Lankan life.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {legalAreas.map((area) => (
              <div
                key={area.title}
                className="group rounded-2xl border border-border bg-card p-5 hover:border-amber-500/40 hover:bg-amber-500/5 transition-all duration-200 cursor-default"
              >
                <div className="text-3xl mb-3">{area.icon}</div>
                <h3 className="font-bold text-sm text-foreground mb-1">{area.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{area.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ──────────────────────────────────────────────────── */}
      {/* <section className="py-24 bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">Trusted By</span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-foreground">What People Are Saying</h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div
                key={t.name}
                className="rounded-2xl border border-border bg-card p-6 flex flex-col gap-4"
              >
                <div className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="size-4 fill-amber-500 text-amber-500" />
                  ))}
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed flex-1">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="flex items-center gap-3 pt-2 border-t border-border">
                  <div className="size-9 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-xs font-bold text-amber-700 dark:text-amber-400">
                    {t.initials}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-foreground">{t.name}</div>
                    <div className="text-xs text-muted-foreground">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section> */}

      {/* ── DISCLAIMER STRIP ──────────────────────────────────────────────── */}
      <section className="bg-amber-500/8 border-y border-amber-500/20 py-5">
        <div className="max-w-4xl mx-auto px-4 flex items-start sm:items-center gap-3">
          <Shield className="size-5 text-amber-500 shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">Important Disclaimer:</span>{" "}
            LexLK provides legal <span className="font-medium">information</span>, not legal{" "}
            <span className="font-medium">advice</span>. The answers are for educational and informational
            purposes only. For specific legal matters, always consult a qualified Sri Lankan attorney.
          </p>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────────────────── */}
      <section className="py-24 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">FAQ</span>
          </div>
          <Faq1 />
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────────── */}
      <section className="py-28 bg-gradient-to-br from-amber-500/10 via-background to-orange-500/5 border-t border-border">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-semibold mb-6">
            <Scale className="size-3.5" /> Start for Free
          </div>
          <h2 className="text-4xl sm:text-5xl font-extrabold text-foreground mb-5 leading-tight">
            Ready for Legal Clarity?
          </h2>
          <p className="text-muted-foreground mb-10 text-lg max-w-xl mx-auto leading-relaxed">
            Join thousands of Sri Lankans who use LexLK to understand their legal rights, obligations,
            and options — without the expensive consultation fee.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/chat">
              <Button
                size="lg"
                className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold rounded-full px-10 gap-2 text-base shadow-lg shadow-amber-500/25 hover:scale-[1.02] transition-all"
              >
                Start Chatting with LexLK
                <ArrowRight className="size-5" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button
                size="lg"
                variant="outline"
                className="text-base rounded-full px-8 border-border text-foreground hover:bg-muted"
              >
                View Pricing
              </Button>
            </Link>
          </div>
          <p className="mt-6 text-xs text-muted-foreground">
            Free plan available · No credit card required
          </p>
        </div>
      </section>

      {/* ── FOOTER ────────────────────────────────────────────────────────── */}
      <Footer2 />
    </main>
  );
}
