"use client";

import { NomaIcon } from "@/components/noma/m3e";
import type { LabLogEntry, LabLogLevel } from "@/types/lab";

function severityIconName(level: LabLogLevel) {
  if (level === "critical") return "error";
  if (level === "warning") return "warning";
  if (level === "info") return "info";
  return "check_circle";
}

export function LogRow({ log }: { log: LabLogEntry }) {
  return (
    <div className={`noma-log-row noma-log-${log.level}`}>
      <span className="noma-log-icon">
        <NomaIcon name={severityIconName(log.level)} />
      </span>
      <div className="noma-log-copy">
        <div className="noma-log-title">
          <strong>{log.title}</strong>
        </div>
        <p>{log.detail}</p>
        <span className="noma-log-source">
          {log.source} · {log.lab}
        </span>
      </div>
      <time>{log.time}</time>
    </div>
  );
}
