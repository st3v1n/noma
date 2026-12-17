import { NextResponse } from "next/server";
import type { ScanRecord } from "@/types/lab";

const VISION_URL = (process.env.VISION_URL ?? "").trim().replace(/\/+$/, "");
const VISION_SECRET = (process.env.VISION_SECRET ?? "").trim();
const MAX_BYTES = 25 * 1024 * 1024;
const WAIT_SECONDS = 25;
const POLL_MS = 2000;
const POLL_MAX_MS = 30_000;

type AnyRecord = Record<string, unknown>;

function toText(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number") return String(value);
  return fallback;
}

function normalizeConfidence(value: unknown): string {
  if (typeof value === "number") {
    const pct = value <= 1 ? Math.round(value * 100) : Math.round(value);
    return `${Math.max(0, Math.min(100, pct))}%`;
  }
  const text = toText(value, "");
  if (!text) return "--";
  return /%/.test(text) ? text : `${text}%`;
}

function firstString(source: AnyRecord, keys: string[]): string {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function severityLabel(value: unknown): string {
  const text = toText(value, "").toLowerCase();
  if (text === "low" || text === "mild") return "Low";
  if (text === "moderate" || text === "medium") return "Moderate";
  if (text === "high" || text === "severe") return "High";
  if (text === "none" || text === "healthy") return "None";
  return text ? text.replace(/^\w/, (c) => c.toUpperCase()) : "None";
}

function asRecord(value: unknown): AnyRecord {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    return value as AnyRecord;
  }
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as AnyRecord;
      }
    } catch {
      /* not JSON */
    }
  }
  return {};
}

function reportFrom(result: AnyRecord): AnyRecord {
  const overall = asRecord(result.overall);
  if (Object.keys(overall).length) return overall;
  const findings = result.findings;
  if (Array.isArray(findings)) {
    for (const finding of findings) {
      const report = asRecord(asRecord(finding).report);
      if (Object.keys(report).length) return report;
    }
  }
  return {};
}

function normalizeResult(
  result: AnyRecord,
  meta: { id: string; crop: string },
): ScanRecord {
  const report = reportFrom(result);
  const findings = Array.isArray(result.findings)
    ? (result.findings as unknown[]).map(asRecord)
    : [];
  const top = findings[0] ?? {};
  const label = toText(top.label, "");
  const healthy = top.healthy === true;
  const framesScanned =
    typeof result.frames_scanned === "number" ? result.frames_scanned : null;
  const elapsedS =
    typeof result.elapsed_s === "number" ? result.elapsed_s : null;
  const kind = result.kind === "video" ? "Video" : "Image";

  const finding =
    firstString(report, [
      "condition",
      "disease",
      "finding",
      "diagnosis",
      "class",
      "name",
      "prediction",
    ]) || (healthy ? "Healthy" : label) || "Healthy";

  const severity =
    report.severity !== undefined ? severityLabel(report.severity) : "None";

  const riskContext =
    firstString(report, ["risk_context", "risk", "riskContext"]) ||
    [
      kind,
      framesScanned !== null
        ? `${framesScanned} frame${framesScanned === 1 ? "" : "s"}`
        : null,
      elapsedS !== null ? `${elapsedS}s` : null,
    ]
      .filter(Boolean)
      .join(" · ");

  return {
    id: meta.id,
    crop: firstString(result, ["crop", "plant", "species"]) || meta.crop,
    date: "Today",
    finding,
    severity,
    confidence: normalizeConfidence(
      report.confidence ?? report.score ?? report.probability ?? top.conf ?? "",
    ),
    symptoms:
      firstString(report, [
        "symptoms",
        "signs",
        "description",
        "summary",
        "notes",
      ]) || "—",
    action:
      firstString(report, [
        "action",
        "recommendation",
        "treatment",
        "advice",
        "management",
      ]) || "Continue routine monitoring.",
    riskContext: riskContext || "—",
    status: "done",
    thumbUrl:
      typeof result.image_url === "string" && result.image_url
        ? result.image_url
        : undefined,
  };
}

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "ngrok-skip-browser-warning": "true",
  };
  if (VISION_SECRET) headers["x_api_key"] = VISION_SECRET;
  return headers;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart form data" },
      { status: 400 },
    );
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Expected a file field named 'file'" },
      { status: 400 },
    );
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "File is empty" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `File exceeds ${Math.round(MAX_BYTES / 1024 / 1024)} MB limit` },
      { status: 413 },
    );
  }

  if (!VISION_URL) {
    return NextResponse.json(
      { error: "VISION_URL is not configured" },
      { status: 503 },
    );
  }

  const meta = {
    id: `scan-${Date.now()}`,
    crop: file.name.replace(/\.[^.]+$/, "").trim() || "Leaf frame",
  };

  try {
    const analyzeUrl = `${VISION_URL}/analyze?wait=${WAIT_SECONDS}`;
    const upstream = new FormData();
    upstream.append("file", file);

    const res = await fetch(analyzeUrl, {
      method: "POST",
      body: upstream,
      headers: authHeaders(),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: `Vision service HTTP ${res.status}` },
        { status: 502 },
      );
    }

    let job = (await res.json().catch(() => ({}))) as AnyRecord;

    const deadline = Date.now() + POLL_MAX_MS;
    while (
      (job.status === "queued" || job.status === "processing") &&
      Date.now() < deadline &&
      typeof job.job_id === "string"
    ) {
      await sleep(POLL_MS);
      const statusRes = await fetch(
        `${VISION_URL}/analyze/${job.job_id}`,
        { headers: authHeaders(), signal: AbortSignal.timeout(20_000) },
      );
      if (statusRes.ok) {
        job = (await statusRes.json().catch(() => job)) as AnyRecord;
      }
    }

    if (job.status === "failed") {
      return NextResponse.json(
        { error: toText(job.error, "Vision analysis failed") },
        { status: 502 },
      );
    }
    if (job.status !== "done") {
      return NextResponse.json(
        { error: "Vision analysis timed out" },
        { status: 504 },
      );
    }

    const scan = normalizeResult(asRecord(job.result), meta);
    return NextResponse.json({ scan });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Vision service unreachable" },
      { status: 502 },
    );
  }
}
