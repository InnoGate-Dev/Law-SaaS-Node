"use client";

import React, { useState, useEffect } from "react";
import NithiAIDisclaimer from "@/app/agreements/NithiAI_Disclaimer";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DisclaimerModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShow(true);
      document.body.style.overflow = "hidden";
    } else {
      setShow(false);
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-background rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-border animate-in zoom-in-95 duration-300">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
          <div>
            <h2 className="text-xl font-bold text-foreground">Important Disclaimer</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Please read and accept to continue</p>
          </div>
          <button
            onClick={onClose}
            title="Close disclaimer"
            className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto bg-[#f9f7f4]">
          <NithiAIDisclaimer />
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border bg-background flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-muted-foreground text-center sm:text-left italic">
            By closing this or clicking "I Understand", you acknowledge the limitations of Nithi AI.
          </p>
          <Button
            onClick={onClose}
            className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold rounded-full px-8 shadow-lg shadow-amber-500/20"
          >
            I Understand & Accept
          </Button>
        </div>
      </div>
    </div>
  );
}
