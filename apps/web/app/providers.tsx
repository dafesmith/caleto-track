"use client";

import { KeyboardShortcutProvider, TooltipProvider } from "@dub/ui";
import PlausibleProvider from "next-plausible";
import { ReactNode } from "react";
import { Toaster } from "sonner";

export default function RootProviders({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      {/* Caleto: off. Dub's code sent every page view to Dub's own
          Plausible account; we don't send visitor data to Dub. */}
      <PlausibleProvider enabled={false}>
        <KeyboardShortcutProvider>
          <Toaster className="pointer-events-auto" position="bottom-center" />
          {children}
        </KeyboardShortcutProvider>
      </PlausibleProvider>
    </TooltipProvider>
  );
}
