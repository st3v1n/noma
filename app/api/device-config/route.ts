import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db.types";
import { supabase } from "@/lib/db";

const SUPABASE_URL = "https://iyplnxslvbjfekdiejzy.supabase.co";

type PatchBody = {
  deviceId?: string;
  temperature_control_enabled?: boolean;
  humidity_control_enabled?: boolean;
  desired_temperature?: number;
  desired_humidity?: number;
  temperature_hysteresis?: number;
  humidity_hysteresis?: number;
};

function getWriteClient() {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_KEY;
  if (serviceKey) {
    return {
      client: createClient<Database>(SUPABASE_URL, serviceKey),
      hasServiceKey: true,
    };
  }
  return { client: supabase, hasServiceKey: false };
}

export async function PATCH(request: Request) {
  let body: PatchBody;
  try {
    body = (await request.json()) as PatchBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const deviceId = body.deviceId?.trim();
  if (!deviceId) {
    return NextResponse.json({ error: "deviceId is required" }, { status: 400 });
  }

  const patch: Database["public"]["Tables"]["device_configurations"]["Update"] = {};

  if (typeof body.temperature_control_enabled === "boolean") {
    patch.temperature_control_enabled = body.temperature_control_enabled;
  }
  if (typeof body.humidity_control_enabled === "boolean") {
    patch.humidity_control_enabled = body.humidity_control_enabled;
  }
  if (typeof body.desired_temperature === "number") {
    if (body.desired_temperature < 0 || body.desired_temperature > 60) {
      return NextResponse.json(
        { error: "desired_temperature must be between 0 and 60 °C" },
        { status: 400 },
      );
    }
    patch.desired_temperature = body.desired_temperature;
  }
  if (typeof body.temperature_hysteresis === "number") {
    if (body.temperature_hysteresis <= 0 || body.temperature_hysteresis > 10) {
      return NextResponse.json(
        { error: "temperature_hysteresis must be > 0 and <= 10 °C" },
        { status: 400 },
      );
    }
    patch.temperature_hysteresis = body.temperature_hysteresis;
  }
  if (typeof body.desired_humidity === "number") {
    if (body.desired_humidity < 0 || body.desired_humidity > 100) {
      return NextResponse.json(
        { error: "desired_humidity must be between 0 and 100%" },
        { status: 400 },
      );
    }
    patch.desired_humidity = body.desired_humidity;
  }
  if (typeof body.humidity_hysteresis === "number") {
    if (body.humidity_hysteresis <= 0 || body.humidity_hysteresis > 20) {
      return NextResponse.json(
        { error: "humidity_hysteresis must be > 0 and <= 20%" },
        { status: 400 },
      );
    }
    patch.humidity_hysteresis = body.humidity_hysteresis;
  }

  if (
    typeof patch.desired_temperature === "number" &&
    typeof patch.temperature_hysteresis === "number" &&
    (patch.desired_temperature - patch.temperature_hysteresis < 0 ||
      patch.desired_temperature + patch.temperature_hysteresis > 60)
  ) {
    return NextResponse.json(
      { error: "Temperature band (target ± hysteresis) must stay within 0–60 °C" },
      { status: 400 },
    );
  }

  if (
    typeof patch.desired_humidity === "number" &&
    typeof patch.humidity_hysteresis === "number" &&
    patch.desired_humidity - patch.humidity_hysteresis < 0
  ) {
    return NextResponse.json(
      { error: "Humidity target − hysteresis cannot be below 0%" },
      { status: 400 },
    );
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { error: "No valid configuration fields provided" },
      { status: 400 },
    );
  }

  const { client, hasServiceKey } = getWriteClient();
  const { data, error } = await client
    .from("device_configurations")
    .update(patch)
    .eq("device_id", deviceId)
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        needsServiceKey: !hasServiceKey,
        error: hasServiceKey
          ? error.message
          : "Write blocked by Supabase RLS: add SUPABASE_SERVICE_ROLE_KEY to .env.local so the server route can update device_configurations.",
      },
      { status: hasServiceKey ? 500 : 403 },
    );
  }

  if (!data) {
    return NextResponse.json(
      {
        ok: false,
        needsServiceKey: !hasServiceKey,
        error: hasServiceKey
          ? `No device_configurations row found for ${deviceId}`
          : "Add SUPABASE_SERVICE_ROLE_KEY to .env.local to update device_configurations.",
      },
      { status: hasServiceKey ? 404 : 403 },
    );
  }

  return NextResponse.json({ ok: true, config: data });
}
