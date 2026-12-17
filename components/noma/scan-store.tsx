"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import type { ScanRecord } from "@/types/lab";

type ScanContextValue = {
  scans: ScanRecord[];
  submitting: boolean;
  submitScan: (file: File) => Promise<void>;
};

const ScanContext = createContext<ScanContextValue | null>(null);

function nowLabel() {
  return new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  });
}

export function useScans(): ScanContextValue {
  const value = useContext(ScanContext);
  if (!value) {
    throw new Error("useScans must be used within a ScanProvider");
  }
  return value;
}

export function ScanProvider({ children }: { children: ReactNode }) {
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const submitScan = useCallback(async (file: File) => {
    const id = `scan-${Date.now()}`;
    const thumbUrl = URL.createObjectURL(file);
    const crop = file.name.replace(/\.[^.]+$/, "").trim() || "Leaf frame";

    const pending: ScanRecord = {
      id,
      crop,
      date: `Today · ${nowLabel()}`,
      finding: "Analyzing…",
      severity: "--",
      confidence: "--",
      symptoms: "Frame queued for Plant Doctor scoring.",
      action: "Processing…",
      riskContext: "Pending",
      status: "processing",
      thumbUrl,
    };

    setScans((current) => [pending, ...current]);
    setSubmitting(true);

    try {
      const body = new FormData();
      body.append("file", file);

      const res = await fetch("/api/scan", { method: "POST", body });
      const payload = (await res.json().catch(() => ({}))) as {
        scan?: ScanRecord;
        error?: string;
      };

      if (!res.ok || !payload.scan) {
        throw new Error(payload.error ?? `Scan failed (${res.status})`);
      }

      setScans((current) =>
        current.map((scan) =>
          scan.id === id
            ? {
                ...payload.scan!,
                id,
                status: "done",
                thumbUrl: payload.scan!.thumbUrl ?? thumbUrl,
              }
            : scan,
        ),
      );
    } catch {
      setScans((current) =>
        current.map((scan) =>
          scan.id === id
            ? {
                ...scan,
                finding: "Scan failed",
                severity: "--",
                confidence: "--",
                symptoms: "Could not score this frame.",
                action: "Try again or confirm with an agronomist.",
                riskContext: "Error",
                status: "error",
              }
            : scan,
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }, []);

  return (
    <ScanContext.Provider value={{ scans, submitting, submitScan }}>
      {children}
    </ScanContext.Provider>
  );
}
