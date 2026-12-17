"use client";

import { useEffect, useState } from "react";
import { M3eIconButton, NomaIcon } from "@/components/noma/m3e";
import { GLOSSARY, type GlossaryKey } from "@/lib/glossary";

/**
 * Tap-activated glossary popover button (`i`) that never relies on hover and works across mobile and overflow containers.
 */
export function InfoTip({
  entryKey,
  onDark = false,
}: {
  entryKey: GlossaryKey;
  onDark?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const entry = GLOSSARY[entryKey];

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!entry) return null;

  return (
    <span
      className={`noma-infotip-wrap ${onDark ? "noma-infotip-dark" : ""}`}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        aria-expanded={open}
        aria-label={`Info about ${entry.label}`}
        className="noma-infotip-btn"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <NomaIcon name="info" />
      </button>

      {open ? (
        <span className="noma-infotip-layer" role="presentation">
          <button
            aria-label="Close tooltip"
            className="noma-infotip-backdrop"
            onClick={() => setOpen(false)}
            type="button"
          />
          <span
            aria-label={entry.label}
            className="noma-infotip-popover"
            role="dialog"
          >
            <span className="noma-infotip-head">
              <strong>{entry.label}</strong>
              {entry.isModel ? (
                <span className="noma-infotip-model-tag">Model</span>
              ) : null}
              <M3eIconButton
                aria-label="Close"
                onClick={() => setOpen(false)}
                size="extra-small"
                variant="standard"
              >
                <NomaIcon name="close" />
              </M3eIconButton>
            </span>
            <span className="noma-infotip-detail">{entry.detail}</span>
            {entry.howUsed ? (
              <span className="noma-infotip-used">
                How NOMA uses it: {entry.howUsed}
              </span>
            ) : null}
          </span>
        </span>
      ) : null}
    </span>
  );
}
