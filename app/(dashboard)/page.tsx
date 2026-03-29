import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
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
import { Particles } from "@/components/ui/particles";

const legalAreas = [
  {
    icon: "🏛️",
    title: "Constitutional Law",
    desc: "Fundamental rights, state powers, and constitutional provisions",
    category: "Public Law",
    accent: "from-amber-500 to-yellow-500",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
    text: "text-amber-600 dark:text-amber-400",
  },
  {
    icon: "📜",
    title: "Roman-Dutch Law",
    desc: "Foundational common law covering property, contracts, and civil rights",
    category: "Civil Law",
    accent: "from-orange-500 to-amber-500",
    bg: "bg-orange-500/10",
    border: "border-orange-500/30",
    text: "text-orange-600 dark:text-orange-400",
  },
  {
    icon: "📂",
    title: "Civil Procedure Code",
    desc: "Rules and processes governing civil court litigation and dispute resolution",
    category: "Procedure",
    accent: "from-sky-500 to-blue-500",
    bg: "bg-sky-500/10",
    border: "border-sky-500/30",
    text: "text-sky-600 dark:text-sky-400",
  },
  {
    icon: "🚨",
    title: "Code of Criminal Procedure",
    desc: "Legal procedures for criminal investigations, arrests, bail, and trials",
    category: "Procedure",
    accent: "from-red-500 to-rose-500",
    bg: "bg-red-500/10",
    border: "border-red-500/30",
    text: "text-red-600 dark:text-red-400",
  },
  {
    icon: "🔎",
    title: "Evidence",
    desc: "Rules governing the admissibility of facts, witness testimony, and legal proof",
    category: "Procedure",
    accent: "from-violet-500 to-purple-500",
    bg: "bg-violet-500/10",
    border: "border-violet-500/30",
    text: "text-violet-600 dark:text-violet-400",
  },
  {
    icon: "⛰️",
    title: "Kandyan Law",
    desc: "Customary personal laws of Kandyan Sinhalese on marriage, property & succession",
    category: "Personal Law",
    accent: "from-emerald-500 to-teal-500",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
    text: "text-emerald-600 dark:text-emerald-400",
  },
  {
    icon: "🤝",
    title: "Marriage & Divorce (Muslim)",
    desc: "Legal framework for Muslim personal law, Quazi courts, and family matters",
    category: "Personal Law",
    accent: "from-teal-500 to-cyan-500",
    bg: "bg-teal-500/10",
    border: "border-teal-500/30",
    text: "text-teal-600 dark:text-teal-400",
  },
  {
    icon: "⚖️",
    title: "Penal Code",
    desc: "Statutory definitions of criminal offences, liabilities, and punishments",
    category: "Criminal Law",
    accent: "from-rose-500 to-red-600",
    bg: "bg-rose-500/10",
    border: "border-rose-500/30",
    text: "text-rose-600 dark:text-rose-400",
  },
  {
    icon: "🌴",
    title: "The Tesawalamai",
    desc: "Customary laws of Jaffna inhabitants regarding property, succession, and obligations",
    category: "Personal Law",
    accent: "from-lime-500 to-green-500",
    bg: "bg-lime-500/10",
    border: "border-lime-500/30",
    text: "text-lime-600 dark:text-lime-400",
  },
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
    quote:
      "I needed to understand my rights as a tenant being evicted. LexLK gave me a clear breakdown of the Rent Act provisions within seconds.",
    name: "Priya S.",
    role: "Colombo, IT Professional",
    initials: "PS",
  },
  {
    quote:
      "As a small business owner, I use LexLK to quickly check contract clauses and understand my obligations before signing agreements.",
    name: "Ranjith F.",
    role: "Kandy, Entrepreneur",
    initials: "RF",
  },
  {
    quote:
      "We recommend LexLK to first-year law students to quickly look up case summaries and relevant statutory provisions.",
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
        <Particles className="absolute inset-0" />
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-amber-500/5 blur-3xl translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-orange-500/5 blur-3xl -translate-x-1/2 translate-y-1/2" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-400 text-xs font-semibold mb-8 shadow-sm">
            <Image
              src="/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png"
              alt="LexLK Logo"
              width={16}
              height={16}
              className="object-contain"
            />
            AI-Powered Sri Lankan Legal Assistant
            <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-500/20 text-[10px] font-bold">
              BETA
            </span>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-foreground tracking-tight leading-[1.08]">
            Sri Lankan Law,
            <span className="block mt-2 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 bg-clip-text text-transparent">
              Explained Instantly
            </span>
          </h1>

          <p className="mt-7 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            LexLK is your AI legal companion trained on Sri Lankan statutes,
            case law, and legal procedures. Ask any question — get clear,
            accurate answers in seconds.
          </p>

          {/* Trust signals */}
          <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {[
              "Trained on Sri Lankan Law",
              "Free to Start",
              "Bilingual (EN / SI)",
            ].map((item) => (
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
            <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
              Simple Process
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-foreground">
              How LexLK Works
            </h2>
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
                  <h3 className="font-bold text-lg text-foreground mb-2">
                    {s.title}
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {s.desc}
                  </p>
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
            <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
              Why LexLK
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold text-foreground">
              Built for Sri Lankan Legal Needs
            </h2>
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
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── LEGAL AREAS ───────────────────────────────────────────────────── */}
      <section className="relative py-28 overflow-hidden bg-gradient-to-br from-background via-muted/40 to-amber-50/30 dark:to-amber-950/10">
        {/* Ambient blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-10 right-0 w-[500px] h-[500px] rounded-full bg-amber-400/6 blur-3xl translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-orange-500/6 blur-3xl -translate-x-1/4" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-6">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-3">
              Coverage
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
              Areas of Sri Lankan Law
            </h2>
            <p className="mt-4 text-muted-foreground max-w-xl mx-auto leading-relaxed">
              LexLK is trained across the full spectrum of Sri Lankan statutes —
              ask questions in any area below.
            </p>
          </div>

          {/* Mini stat strip */}
          <div className="flex flex-wrap justify-center gap-6 mb-12">
            {[
              { value: "9+", label: "Legal Domains" },
              // { value: "500+", label: "Acts & Statutes" },
              { value: "100%", label: "Sri Lankan Law" },
            ].map((s) => (
              <div
                key={s.label}
                className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-background border border-border shadow-sm"
              >
                <span className="text-base font-extrabold text-amber-600 dark:text-amber-400">
                  {s.value}
                </span>
                <span className="text-xs text-muted-foreground font-medium">
                  {s.label}
                </span>
              </div>
            ))}
          </div>

          {/* Cards grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {legalAreas.map((area) => (
              <Link
                key={area.title}
                href={`/chat?q=${encodeURIComponent(`Explain ${area.title} under Sri Lankan law`)}`}
                className="group relative flex flex-col rounded-2xl bg-card border border-border overflow-hidden shadow-sm hover:shadow-xl hover:shadow-amber-500/10 hover:-translate-y-1 transition-all duration-300 cursor-pointer"
              >
                {/* Gradient accent top bar */}
                <div className={`h-1 w-full bg-gradient-to-r ${area.accent}`} />

                <div className="flex flex-col flex-1 p-5">
                  {/* Icon + category row */}
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className={`size-12 rounded-xl ${area.bg} ${area.border} border flex items-center justify-center text-2xl shadow-sm`}
                    >
                      {area.icon}
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${area.bg} ${area.text} border ${area.border}`}
                    >
                      {area.category}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="font-bold text-foreground text-sm leading-snug mb-2 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                    {area.title}
                  </h3>

                  {/* Description */}
                  <p className="text-xs text-muted-foreground leading-relaxed flex-1">
                    {area.desc}
                  </p>

                  {/* Hover CTA */}
                  <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 opacity-0 group-hover:opacity-100 -translate-y-1 group-hover:translate-y-0 transition-all duration-200">
                    Ask LexLK about this
                    <ChevronRight className="size-3.5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Bottom CTA */}
          <div className="mt-14 text-center">
            <p className="text-sm text-muted-foreground mb-5">
              Don't see your legal area?{" "}
              <span className="font-medium text-foreground">
                Just ask — LexLK can answer across all Sri Lankan statutes.
              </span>
            </p>
            <Link href="/chat">
              <Button className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold rounded-full px-8 gap-2 shadow-md hover:shadow-amber-500/30 hover:scale-[1.02] transition-all">
                Ask Your Legal Question <ArrowRight className="size-4" />
              </Button>
            </Link>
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
            <span className="font-semibold text-foreground">
              Important Disclaimer:
            </span>{" "}
            LexLK provides legal{" "}
            <span className="font-medium">information</span>, not legal{" "}
            <span className="font-medium">advice</span>. The answers are for
            educational and informational purposes only. For specific legal
            matters, always consult a qualified Sri Lankan attorney.
          </p>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────────────────── */}
      <section className="py-24 bg-muted/30">
        <div className="max-w-3xl mx-auto px-4">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
              FAQ
            </span>
          </div>
          <Faq1 />
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────────── */}
      <section className="py-28 bg-gradient-to-br from-amber-500/10 via-background to-orange-500/5 border-t border-border">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-semibold mb-6">
            <Image
              src="/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png"
              alt="LexLK Logo"
              width={16}
              height={16}
              className="object-contain"
            />{" "}
            Start for Free
          </div>
          <h2 className="text-4xl sm:text-5xl font-extrabold text-foreground mb-5 leading-tight">
            Ready for Legal Clarity?
          </h2>
          <p className="text-muted-foreground mb-10 text-lg max-w-xl mx-auto leading-relaxed">
            Join thousands of Sri Lankans who use LexLK to understand their
            legal rights, obligations, and options — without the expensive
            consultation fee.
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
            {/*<Link href="/pricing">
              <Button
                size="lg"
                variant="outline"
                className="text-base rounded-full px-8 border-border text-foreground hover:bg-muted"
              >
                View Pricing
              </Button>
            </Link>*/}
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
