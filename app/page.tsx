import { Suspense } from "react";
import { io } from "next/cache";
import { NomaDashboard } from "@/components/noma/dashboard";
import { NomaLoadingScreen } from "@/components/noma/loading-screen";
import { getLabs } from "@/lib/query";

const MIN_LOADING_MS = 1500;

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function LabsWorkspace() {
  await io();
  const [labs] = await Promise.all([getLabs(), delay(MIN_LOADING_MS)]);
  return <NomaDashboard initialLabs={labs} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="noma-root">
          <NomaLoadingScreen />
        </div>
      }
    >
      <LabsWorkspace />
    </Suspense>
  );
}
