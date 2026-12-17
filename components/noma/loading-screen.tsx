"use client";

import { M3eShape, NomaIcon } from "@/components/noma/m3e";

export function NomaLoadingScreen() {
  return (
    <main
      aria-label="Loading NOMA"
      className="noma-loading-screen"
      role="status"
    >
      <M3eShape className="noma-loading-blob" name="soft-burst">
        <NomaIcon filled name="eco" />
      </M3eShape>
      <span className="noma-loading-wordmark">NOMA</span>
    </main>
  );
}
