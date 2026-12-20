"use client";

import * as React from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaContextValue {
  canInstall: boolean;
  isInstalled: boolean;
  install: () => Promise<void>;
}

const PwaContext = React.createContext<PwaContextValue>({
  canInstall: false,
  isInstalled: false,
  install: async () => {},
});

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = React.useState(false);
  const { toast } = useToast();

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const checkStandalone = () => {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone ===
          true;
      setIsInstalled(standalone);
    };
    checkStandalone();

    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        navigator.serviceWorker
          .register("/sw.js", { scope: "/" })
          .catch((err) => {
            console.warn("Service worker registration skipped:", err);
          });
      } else {
        // Avoid stale /_next/static chunks during local development
        navigator.serviceWorker.getRegistrations().then((regs) => {
          for (const reg of regs) reg.unregister().catch(() => {});
        });
        if ("caches" in window) {
          caches.keys().then((keys) => {
            for (const key of keys) {
              if (key.startsWith("reelhouse-")) caches.delete(key).catch(() => {});
            }
          });
        }
      }
    }

    const handlePrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      toast({
        title: "Reelhouse installed",
        description: "Launch it anytime straight from your home screen or dock.",
        variant: "success",
      });
    };

    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, [toast]);

  const install = React.useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    toast({
      title: isIos ? "Add to Home Screen" : "Install Reelhouse App",
      description: isIos
        ? "Tap the Share button in Safari, then choose 'Add to Home Screen'."
        : "Open your browser menu and select 'Install Reelhouse' or 'Add to dock'.",
    });
  }, [deferredPrompt, toast]);

  return (
    <PwaContext.Provider
      value={{
        canInstall: Boolean(deferredPrompt),
        isInstalled,
        install,
      }}
    >
      {children}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  return React.useContext(PwaContext);
}

export function InstallAppButton({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { isInstalled, install } = usePwa();
  if (isInstalled) return null;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={install}
      className={className}
      title="Install Reelhouse Progressive Web App"
    >
      <Download className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
      <span className={compact ? "hidden sm:inline" : ""}>Install App</span>
    </Button>
  );
}
