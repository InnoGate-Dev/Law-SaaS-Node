import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface MenuItem {
  title: string;
  links: {
    text: string;
    url: string;
  }[];
}

interface Footer2Props {
  className?: string;
  menuItems?: MenuItem[];
  copyright?: string;
  bottomLinks?: {
    text: string;
    url: string;
  }[];
}

const Footer2 = ({
  className,
  menuItems = [
    {
      title: "Product",
      links: [
        { text: "Home", url: "/" },
        { text: "Chat with Nithi AI", url: "/chat" },
       // { text: "Pricing", url: "/pricing" },
      ],
    },
    // {
    //   title: "Legal Areas",
    //   links: [
    //     { text: "Family Law", url: "/chat" },
    //     { text: "Property Law", url: "/chat" },
    //     { text: "Company Law", url: "/chat" },
    //     { text: "Criminal Law", url: "/chat" },
    //     { text: "Labour Law", url: "/chat" },
    //   ],
    // },
    // {
    //   title: "Resources",
    //   links: [
    //     { text: "Sri Lankan Parliament", url: "https://www.parliament.lk" },
    //     { text: "Supreme Court", url: "https://www.supremecourt.lk" },
    //     { text: "Legal Aid Commission", url: "https://www.legalaid.gov.lk" },
    //   ],
    // },
    // {
    //   title: "Company",
    //   links: [
    //     { text: "About", url: "#" },
    //     { text: "Contact", url: "#" },
    //     { text: "Privacy Policy", url: "#" },
    //     { text: "Terms of Service", url: "#" },
    //   ],
    // },
  ],
  copyright = `© ${new Date().getFullYear()} Nithi AI. All rights reserved.`,
  bottomLinks = [
    { text: "Terms of Service", url: "/agreements/terms-of-service" },
    { text: "Privacy Policy", url: "/agreements/privacy-policy" },
    { text: "User Agreement", url: "/agreements/user-agreement" },
    { text: "Disclaimer", url: "/agreements/disclaimer" },
  ],
}: Footer2Props) => {
  return (
    <footer className={cn("bg-muted/50 border-t border-border", className)}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-6">
          {/* Brand */}
          <div className="col-span-2 mb-4 lg:mb-0">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <Image
                src="/ChatGPT_Image_Mar_29__2026__09_52_57_PM-removebg-preview.png"
                alt="Nithi AI Logo"
                width={32}
                height={32}
                className="object-contain"
              />
              <span className="text-lg font-extrabold text-foreground">Nithi AI</span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-56">
              AI-powered legal assistant trained on Sri Lankan law. Making legal information accessible for everyone.
            </p>
            <p className="mt-4 text-xs text-muted-foreground border border-border rounded-lg px-3 py-2 bg-background max-w-56">
              📋 Provides legal <strong>information</strong>, not legal <strong>advice</strong>.
            </p>
          </div>

          {/* Menu columns */}
          {menuItems.map((section, sectionIdx) => (
            <div key={sectionIdx}>
              <h3 className="mb-4 text-sm font-bold text-foreground">{section.title}</h3>
              <ul className="space-y-3 text-muted-foreground">
                {section.links.map((link, linkIdx) => (
                  <li key={linkIdx} className="text-sm font-medium hover:text-foreground transition-colors">
                    <a href={link.url} target={link.url.startsWith("http") ? "_blank" : undefined} rel={link.url.startsWith("http") ? "noopener noreferrer" : undefined}>
                      {link.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col justify-between gap-4 border-t border-border pt-8 text-sm font-medium text-muted-foreground md:flex-row md:items-center">
          <p>{copyright}</p>
          <ul className="flex flex-wrap gap-4">
            {bottomLinks.map((link, linkIdx) => (
              <li key={linkIdx} className="hover:text-foreground transition-colors">
                <a href={link.url}>{link.text}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
};

export { Footer2 };
