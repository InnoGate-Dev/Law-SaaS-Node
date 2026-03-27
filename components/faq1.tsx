import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  className?: string;
}

interface Faq1Props {
  heading?: string;
  items?: FaqItem[];
  className?: string;
}

const Faq1 = ({
  heading = "Frequently Asked Questions",
  items = [
    {
      id: "faq-1",
      question: "What is LexLK and how does it work?",
      answer:
        "LexLK is an AI-powered legal assistant trained specifically on Sri Lankan law — including Acts of Parliament, regulations, gazettes, and court judgments. You simply type your question in plain English or Sinhala, and LexLK searches its legal knowledge base to provide a clear, cited answer.",
    },
    {
      id: "faq-2",
      question: "Is LexLK a replacement for a lawyer?",
      answer:
        "No. LexLK provides legal information, not legal advice. It can help you understand what the law says, identify relevant Acts, and guide you on general procedures. For specific legal matters — such as court proceedings, contracts, or disputes — you should always consult a qualified Sri Lankan attorney.",
    },
    {
      id: "faq-3",
      question: "Which areas of Sri Lankan law does LexLK cover?",
      answer:
        "LexLK covers a broad range of Sri Lankan legal areas including Constitutional Law, Family Law (Marriage Registration Ordinance, Divorce, Adoption), Property Law (Land Registration, Deeds), Criminal Law (Penal Code), Labour Law (Termination of Employment, EPF/ETF), Company Law (Companies Act No. 07 of 2007), Consumer Protection, and Administrative/Public Law.",
    },
    {
      id: "faq-4",
      question: "Can LexLK answer questions in Sinhala?",
      answer:
        "Yes. LexLK supports both English and Sinhala. You can ask your question in either language and receive a clear response. This makes legal information accessible to a much wider audience across Sri Lanka.",
    },
    {
      id: "faq-5",
      question: "How accurate is LexLK?",
      answer:
        "LexLK achieves high accuracy by grounding responses in verified Sri Lankan legal documents. Every answer includes citations to the relevant Act, Section, or case. However, laws change over time — always verify critical information against the official government gazette or consult a solicitor.",
    },
    {
      id: "faq-6",
      question: "Is my conversation data private?",
      answer:
        "Yes. All conversations are encrypted and stored securely. Your legal queries are not shared with third parties. You can delete your conversation history at any time from your account settings.",
    },
    {
      id: "faq-7",
      question: "How much does LexLK cost?",
      answer:
        "LexLK offers a free Base plan with generous monthly usage. Upgraded plans (Pro Individual and Pro Team) unlock higher usage limits, priority processing, and team collaboration features. View our Pricing page for full details.",
    },
  ],
  className,
}: Faq1Props) => {
  return (
    <section className={cn("", className)}>
      <div className="container max-w-3xl">
        <h2 className="mb-4 text-3xl font-bold md:mb-10 md:text-4xl">
          {heading}
        </h2>
        <Accordion type="single" collapsible>
          {items.map((item, index) => (
            <AccordionItem key={index} value={`item-${index}`}>
              <AccordionTrigger className="font-semibold hover:no-underline text-left">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground leading-relaxed">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
};

export { Faq1 };
