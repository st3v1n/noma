import { Suspense } from "react";
import { io } from "next/cache";
import { NomaDashboard } from "@/components/noma/dashboard";
import { getLabs } from "@/lib/query";

async function LabsWorkspace() {
  await io();
  const labs = await getLabs();
  return <NomaDashboard initialLabs={labs} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="noma-root">
          <main className="noma-main">
            <p className="noma-page-loading">Loading labs…</p>
          </main>
        </div>
      }
    >
      <LabsWorkspace />
    </Suspense>
  );
}
