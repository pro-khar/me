import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Download, ExternalLink, Loader2, X } from "lucide-react";
import { Button } from "../ui/button";

// Cloudflare's published "always passes" test key is used in dev when no key is set.
const SITE_KEY: string =
  import.meta.env.VITE_TURNSTILE_SITE_KEY ??
  (import.meta.env.DEV ? "1x00000000000000000000AA" : "");
const TURNSTILE_ACTION = "resume-download";
const FILE_NAME = "Prakhar-Verma-Resume.pdf";

type TurnstileOptions = {
  sitekey: string;
  action?: string;
  theme?: "light" | "dark" | "auto";
  callback: (token: string) => void;
  "error-callback"?: () => void;
  "expired-callback"?: () => void;
};

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: TurnstileOptions) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

type Status = "verifying" | "fetching" | "ready" | "error";

export function ResumeDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<Status>("verifying");
  const [error, setError] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  // Keep the fetched PDF for the rest of the visit; release it on unmount.
  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  useEffect(() => {
    if (!open || pdfUrl) return;
    let cancelled = false;

    const fail = (message: string) => {
      if (cancelled) return;
      setError(message);
      setStatus("error");
    };

    const fetchResume = async (token: string) => {
      setStatus("fetching");
      try {
        const res = await fetch("/api/resume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        if (cancelled) return;
        setPdfUrl(URL.createObjectURL(blob));
        setStatus("ready");
      } catch {
        fail("Couldn't fetch the resume. Please try again.");
      }
    };

    loadTurnstile()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          action: TURNSTILE_ACTION,
          theme: document.documentElement.classList.contains("dark")
            ? "dark"
            : "light",
          callback: (token) => void fetchResume(token),
          "error-callback": () =>
            fail("Verification failed. Please try again."),
          "expired-callback": () => {
            if (widgetId.current) window.turnstile?.reset(widgetId.current);
          },
        });
      })
      .catch(() =>
        fail("Couldn't load the verification check. Check your connection.")
      );

    return () => {
      cancelled = true;
      if (widgetId.current) {
        window.turnstile?.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [open, pdfUrl, attempt]);

  // Tokens are single-use, so a retry always starts from a fresh widget.
  const retry = () => {
    setError(null);
    setStatus("verifying");
    setAttempt((n) => n + 1);
  };

  // Closing mid-check discards that attempt, so the next open starts clean.
  const handleOpenChange = (next: boolean) => {
    if (!next && status !== "ready") {
      setError(null);
      setStatus("verifying");
    }
    onOpenChange(next);
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30 backdrop-blur-xs" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 border-[3px] border-black bg-card p-6 font-ibm-mono text-card-foreground shadow-[10px_10px_0px_0px_rgba(0,0,0)] dark:border-white dark:shadow-[10px_10px_0px_0px_rgba(255,255,255)]">
          <Dialog.Close
            aria-label="Close"
            className="absolute right-3 top-3 p-1 hover:bg-primary"
          >
            <X className="size-4" />
          </Dialog.Close>

          <Dialog.Title className="text-lg font-semibold">Resume</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted-foreground">
            {status === "ready"
              ? "Thanks! Your copy is ready."
              : "A quick check that you're human, then it's yours."}
          </Dialog.Description>

          <div className="mt-5 flex min-h-[65px] flex-col items-center justify-center gap-3">
            {status === "ready" && pdfUrl ? (
              <div className="flex w-full flex-col gap-3">
                <Button asChild className="w-full">
                  <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink /> Open resume
                  </a>
                </Button>
                <Button asChild variant="secondary" className="w-full">
                  <a href={pdfUrl} download={FILE_NAME}>
                    <Download /> Download PDF
                  </a>
                </Button>
              </div>
            ) : (
              <>
                <div
                  ref={containerRef}
                  className={status === "verifying" ? "" : "hidden"}
                />
                {status === "fetching" && (
                  <p className="flex items-center gap-2 text-sm">
                    <Loader2 className="size-4 animate-spin" /> Fetching
                    resume…
                  </p>
                )}
                {status === "error" && (
                  <div className="flex flex-col items-center gap-3 text-center">
                    <p className="text-sm text-destructive">{error}</p>
                    <Button size="sm" variant="secondary" onClick={retry}>
                      Try again
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
