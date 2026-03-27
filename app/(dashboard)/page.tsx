import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, Scale, BookOpen, Shield, Gavel } from "lucide-react";

export default function HomePage() {
  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="py-24 bg-gradient-to-b from-background to-muted">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-medium mb-8">
            <Scale className="size-3.5" />
            AI-Powered Sri Lankan Legal Assistant
          </div>
          <h1 className="text-5xl sm:text-6xl font-bold text-foreground tracking-tight leading-tight">
            Understand Sri Lankan Law
            <span className="block mt-2 bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent">
              Instantly, with AI
            </span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            LexLK is your intelligent guide to Sri Lankan statutes, case law,
            and legal procedures. Get clear, accurate legal information in
            seconds.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/chat">
              <Button
                size="lg"
                className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold text-base rounded-full px-8 gap-2"
              >
                Start Chatting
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
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-muted">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-foreground text-center mb-12">
            Built for Sri Lankan Legal Needs
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: <BookOpen className="size-6 text-amber-500" />,
                title: "Sri Lankan Statutes",
                desc: "Covers the full body of Sri Lankan legislation including civil, criminal, commercial, and personal laws.",
              },
              {
                icon: <Gavel className="size-6 text-amber-500" />,
                title: "Case Law & Precedents",
                desc: "Access insights from landmark Supreme Court and Court of Appeal judgments to understand how the law is applied.",
              },
              {
                icon: <Shield className="size-6 text-amber-500" />,
                title: "Rights & Procedures",
                desc: "Understand your fundamental rights, legal procedures, and how to navigate the Sri Lankan justice system.",
              },
            ].map(({ icon, title, desc }) => (
              <div
                key={title}
                className="p-6 rounded-2xl bg-card border border-border hover:border-amber-500/30 transition-all group shadow-sm"
              >
                <div className="size-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-4 group-hover:bg-amber-500/20 transition-all">
                  {icon}
                </div>
                <h3 className="text-base font-semibold text-foreground mb-2">
                  {title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-b from-muted to-background">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-foreground mb-4">
            Ready to get legal clarity?
          </h2>
          <p className="text-muted-foreground mb-8 text-base">
            Start a conversation with LexLK and get answers grounded in Sri
            Lankan law.
          </p>
          <Link href="/chat">
            <Button
              size="lg"
              className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold rounded-full px-10 gap-2 text-base"
            >
              Open LexLK Chat
              <ArrowRight className="size-5" />
            </Button>
          </Link>
          <p className="mt-4 text-xs text-muted-foreground">
            LexLK provides legal information, not legal advice. Always consult a
            qualified lawyer.
          </p>
        </div>
      </section>
    </main>
  );
}
