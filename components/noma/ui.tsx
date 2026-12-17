"use client";

import { useEffect, useState, type ReactNode } from "react";
import { M3eHeading, M3eIconButton, NomaIcon } from "@/components/noma/m3e";

type DrawerProps = {
  open: boolean;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  extra?: ReactNode;
};

/**
 * Right-side modal sheet styled with M3E surface, shape, and spring tokens.
 */
export function Drawer({
  open,
  eyebrow,
  title,
  subtitle,
  wide = false,
  onClose,
  children,
  footer,
  extra,
}: DrawerProps) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div className="noma-drawer-layer" role="presentation">
      <button
        aria-label="Close panel"
        className="noma-drawer-scrim"
        onClick={onClose}
        type="button"
      />
      <section
        aria-label={title}
        aria-modal="true"
        className={`noma-drawer ${wide ? "noma-drawer-wide" : ""} ${
          expanded ? "noma-drawer-page" : ""
        }`}
        role="dialog"
      >
        <header className="noma-drawer-header">
          <div className="min-w-0">
            <M3eHeading
              className="noma-drawer-title"
              emphasized
              level={2}
              size="small"
              variant="headline"
            >
              {title}
            </M3eHeading>
            {subtitle ? (
              <p className="noma-drawer-subtitle">
                {eyebrow ? `${eyebrow} · ` : ""}
                {subtitle}
              </p>
            ) : eyebrow ? (
              <p className="noma-drawer-subtitle">{eyebrow}</p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {extra}
            <M3eIconButton
              aria-label={expanded ? "Exit full page" : "Expand to full page"}
              onClick={() => setExpanded((current) => !current)}
              variant="standard"
            >
              <NomaIcon name={expanded ? "close_fullscreen" : "open_in_full"} />
            </M3eIconButton>
            <M3eIconButton
              aria-label="Close panel"
              onClick={onClose}
              variant="tonal"
            >
              <NomaIcon name="close" />
            </M3eIconButton>
          </div>
        </header>
        <div className="noma-drawer-body">{children}</div>
        {footer ? <footer className="noma-drawer-footer">{footer}</footer> : null}
      </section>
    </div>
  );
}
