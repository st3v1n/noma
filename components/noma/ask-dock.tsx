"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  M3eButton,
  M3eChipSet,
  M3eFab,
  M3eIconButton,
  M3eShape,
  M3eSuggestionChip,
  NomaIcon,
} from "@/components/noma/m3e";
import type { Lab } from "@/types/lab";

type ProposedAction = {
  target: string;
  device: string;
  reason: string;
  nextTempTarget?: number;
  nextTempHysteresis?: number;
};

const thinkingShapes = [
  "4-leaf-clover",
  "12-sided-cookie",
  "8-leaf-clover",
  "flower",
  "puffy",
] as const;

export function AskPanel({
  activeLab,
  onClose,
  onConfirmProposal,
  onReport,
}: {
  activeLab: Lab;
  onClose: () => void;
  onConfirmProposal: (
    labId: string,
    nextTempTarget: number,
    nextTempHysteresis: number,
  ) => void;
  onReport: () => void;
}) {
  const [message, setMessage] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [reply, setReply] = useState<string | null>(null);
  const [proposal, setProposal] = useState<ProposedAction | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [blobTick, setBlobTick] = useState(0);

  const isOffline = activeLab.mode === "offline";

  useEffect(() => {
    if (!thinking) return;
    const id = window.setInterval(() => {
      setBlobTick((c) => (c + 1) % thinkingShapes.length);
    }, 320);
    return () => window.clearInterval(id);
  }, [thinking]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function handleQuery(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setAsked(trimmed);
    setConfirmed(false);
    setThinking(true);
    setReply(null);
    setProposal(null);

    window.setTimeout(() => {
      const lower = trimmed.toLowerCase();
      if (
        lower.includes("band") ||
        lower.includes("set") ||
        lower.includes("plan") ||
        lower.includes("cool") ||
        lower.includes("temp")
      ) {
        if (isOffline) {
          setReply(
            `${activeLab.name} (${activeLab.deviceId}) is offline (${activeLab.connectionStatus}). Reconnect the node before patching device_configurations.`,
          );
          setProposal(null);
        } else {
          setReply(
            `Prepared a configuration proposal for ${activeLab.name} (${activeLab.deviceId}). Confirm below to write device_configurations.`,
          );
          setProposal({
            target: "Temperature band 24–26 °C (target 25 °C, ±1 °C)",
            device: `${activeLab.name} · ${activeLab.deviceId}`,
            reason:
              "Aligns indoor target band with daytime tomato canopy range; ESP32 picks this up on its 2–5s config poll.",
            nextTempTarget: 25,
            nextTempHysteresis: 1,
          });
        }
      } else if (
        lower.includes("wet") ||
        lower.includes("soil") ||
        lower.includes("bay")
      ) {
        setProposal(null);
        setReply(
          activeLab.soilMoisture !== null
            ? `Soil moisture is ${activeLab.soilMoisture}% (temp ${activeLab.soilTemp ?? "--"}°C, EC ${activeLab.soilEc ?? "--"} µS/cm, pH ${activeLab.soilPh ?? "--"}).`
            : `${activeLab.name} soil telemetry is currently -- (awaiting sensor_readings).`,
        );
      } else {
        setProposal(null);
        setReply(
          `${activeLab.name} (${activeLab.deviceId}): Air ${activeLab.airTemp ?? "--"}°C, RH ${activeLab.rh ?? "--"}% (target ${activeLab.desiredTemp}°C / ${activeLab.desiredHumidity}%). Fan ${activeLab.fanActive ? "ON" : "OFF"}, Humidifier ${activeLab.humidifierActive ? "ON" : "OFF"}, Heat demand ${activeLab.heatingActive ? "ON" : "OFF"}.`,
        );
      }
      setThinking(false);
    }, 520);
  }

  function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!message.trim()) return;
    handleQuery(message);
    setMessage("");
  }

  const hasResponseOpen = Boolean(asked || thinking || reply);

  return (
    <div
      aria-label="Ask NOMA"
      aria-modal="true"
      className="noma-ask-scrim-layer"
      role="dialog"
    >
      <button
        aria-label="Close Ask NOMA scrim"
        className="noma-ask-scrim"
        onClick={onClose}
        type="button"
      />

      <div
        className={`noma-ask-dock ${
          hasResponseOpen ? "noma-ask-dock-has-reply" : ""
        }`}
      >
        {hasResponseOpen ? (
          <div className="noma-ask-response-card">
            <div className="noma-ask-response-head">
              <span className="noma-ask-question">{asked}</span>
              <span className="noma-ask-lab-ref">
                {activeLab.name} · {activeLab.deviceId}
              </span>
            </div>

            {thinking ? (
              <div className="noma-ask-thinking">
                <M3eShape
                  className="noma-ask-blob-thinking"
                  name={thinkingShapes[blobTick]}
                >
                  <NomaIcon filled name="star_shine" />
                </M3eShape>
                <span>Reading live device_state &amp; forecast…</span>
              </div>
            ) : (
              <div className="noma-ask-answer">
                {reply ? <p className="noma-ask-reply">{reply}</p> : null}

                {proposal ? (
                  <div className="noma-confirm-card">
                    <div className="noma-confirm-head">
                      <span className="noma-confirm-icon">
                        <NomaIcon name="tune" />
                      </span>
                      <div>
                        <span className="noma-confirm-eyebrow">
                          Confirm change
                        </span>
                        <strong>{proposal.target}</strong>
                      </div>
                    </div>
                    <div className="noma-confirm-meta">
                      <div>
                        <span>Device</span>
                        <strong>{proposal.device}</strong>
                      </div>
                      <div>
                        <span>Reason</span>
                        <p>{proposal.reason}</p>
                      </div>
                    </div>
                    <div className="noma-confirm-actions">
                      {confirmed ? (
                        <span className="noma-confirm-done">
                          <NomaIcon name="check_circle" />
                          Sent to {activeLab.deviceId}
                        </span>
                      ) : (
                        <>
                          <M3eButton
                            onClick={() => {
                              if (
                                proposal.nextTempTarget !== undefined &&
                                proposal.nextTempHysteresis !== undefined
                              ) {
                                onConfirmProposal(
                                  activeLab.id,
                                  proposal.nextTempTarget,
                                  proposal.nextTempHysteresis,
                                );
                              }
                              setConfirmed(true);
                            }}
                            size="small"
                            variant="filled"
                          >
                            Confirm
                          </M3eButton>
                          <M3eButton onClick={onReport} size="small" variant="text">
                            Agronomic report
                            <NomaIcon name="chevron_right" slot="trailing-icon" />
                          </M3eButton>
                        </>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        ) : (
          <div className="noma-ask-chips-float">
            <M3eChipSet>
              <M3eSuggestionChip
                onClick={() => handleQuery("Check soil & root zone")}
                variant="elevated"
              >
                Check soil &amp; root zone
              </M3eSuggestionChip>
              <M3eSuggestionChip
                onClick={() => handleQuery(`Summarize ${activeLab.name}`)}
                variant="elevated"
              >
                Summarize {activeLab.name}
              </M3eSuggestionChip>
              <M3eSuggestionChip
                onClick={() => handleQuery("Set temperature band 24-26")}
                variant="elevated"
              >
                Set band 24–26 °C
              </M3eSuggestionChip>
            </M3eChipSet>
          </div>
        )}

        <form className="noma-ask-input-squircle" onSubmit={submit}>
          <NomaIcon name="star_shine" />
          <input
            aria-label="Ask NOMA"
            onChange={(event) => setMessage(event.target.value)}
            placeholder={`Ask NOMA about ${activeLab.name}…`}
            value={message}
          />
          <M3eIconButton
            aria-label="Send question"
            type="submit"
            variant="filled"
          >
            <NomaIcon name="send" />
          </M3eIconButton>
        </form>
      </div>

      <M3eFab
        aria-label="Close Ask NOMA"
        className="noma-ask-scrim-close"
        onClick={onClose}
        size="medium"
        variant="surface"
      >
        <NomaIcon name="close" />
      </M3eFab>
    </div>
  );
}
