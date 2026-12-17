-- Greenhouse monitoring and control | v1.0 | fresh Supabase project

-- Run once in SQL Editor. Prototype access: shared publishable/anon key.

begin;

grant usage on schema public to anon, authenticated, service_role;

create table public.greenhouses (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    description text,
    latitude double precision check (latitude between -90 and 90),
    longitude double precision check (longitude between -180 and 180),
    altitude real,
    timezone text not null default 'Africa/Lagos',
    is_active boolean not null default true,
    created_at timestamptz not null default now()
);

comment on column public.greenhouses.id is 'Greenhouse ID';

comment on column public.greenhouses.name is 'Display name';

comment on column public.greenhouses.description is 'Optional description';

comment on column public.greenhouses.latitude is 'Latitude';

comment on column public.greenhouses.longitude is 'Longitude';

comment on column public.greenhouses.altitude is 'Elevation, m';

comment on column public.greenhouses.timezone is 'Display timezone';

comment on column public.greenhouses.is_active is 'Administrative status';

comment on column public.greenhouses.created_at is 'Creation time';

create table public.devices (
    device_id text primary key check (length(trim(device_id)) > 0),
    greenhouse_id uuid not null references public.greenhouses(id) on delete restrict,
    device_name text not null,
    device_location text,
    is_active boolean not null default true,
    created_at timestamptz not null default now()
);

comment on column public.devices.device_id is 'Hardware identifier';

comment on column public.devices.greenhouse_id is 'Greenhouse reference';

comment on column public.devices.device_name is 'Display name';

comment on column public.devices.device_location is 'Position inside greenhouse';

comment on column public.devices.is_active is 'Administrative flag';

comment on column public.devices.created_at is 'Creation time';

create table public.sensor_readings (
    id bigint generated always as identity primary key,
    device_id text not null references public.devices(device_id) on delete restrict,
    recorded_at timestamptz not null,
    received_at timestamptz not null default now(),
    air_temperature real check (air_temperature between -40 and 125),
    air_humidity real check (air_humidity between 0 and 100),
    soil_temperature real,
    soil_moisture real check (soil_moisture between 0 and 100),
    soil_ec real check (soil_ec >= 0),
    soil_ph real check (soil_ph between 0 and 14),
    soil_nitrogen real check (soil_nitrogen >= 0),
    soil_phosphorus real check (soil_phosphorus >= 0),
    soil_potassium real check (soil_potassium >= 0),
    fan_active boolean not null,
    humidifier_active boolean not null,
    heating_indicator_active boolean not null,
    desired_temperature real not null check (desired_temperature between 0 and 60),
    desired_humidity real not null check (desired_humidity between 0 and 100),
    unique (device_id, recorded_at)
);

comment on column public.sensor_readings.id is 'Row ID';

comment on column public.sensor_readings.device_id is 'Device reference';

comment on column public.sensor_readings.recorded_at is 'Measurement snapshot time';

comment on column public.sensor_readings.received_at is 'Server insertion time';

comment on column public.sensor_readings.air_temperature is 'Air temperature, °C';

comment on column public.sensor_readings.air_humidity is 'Air relative humidity, %';

comment on column public.sensor_readings.soil_temperature is 'Soil temperature, °C';

comment on column public.sensor_readings.soil_moisture is 'Soil moisture, % (sensor-specific)';

comment on column public.sensor_readings.soil_ec is 'Conductivity, µS/cm';

comment on column public.sensor_readings.soil_ph is 'Soil pH';

comment on column public.sensor_readings.soil_nitrogen is 'Nitrogen reported concentration, mg/kg';

comment on column public.sensor_readings.soil_phosphorus is 'Phosphorus reported concentration, mg/kg';

comment on column public.sensor_readings.soil_potassium is 'Potassium reported concentration, mg/kg';

comment on column public.sensor_readings.fan_active is 'Cooling fan output';

comment on column public.sensor_readings.humidifier_active is 'Humidifier output';

comment on column public.sensor_readings.heating_indicator_active is 'Heating demand indicator';

comment on column public.sensor_readings.desired_temperature is 'Applied temperature target, °C';

comment on column public.sensor_readings.desired_humidity is 'Applied humidity target, %';

create table public.device_heartbeats (
    device_id text primary key references public.devices(device_id) on delete restrict,
    last_seen_at timestamptz not null default now(),
    uptime_seconds bigint check (uptime_seconds >= 0),
    wifi_rssi integer,
    firmware_version text,
    free_heap_bytes integer check (free_heap_bytes >= 0),
    buffered_readings integer check (buffered_readings >= 0)
);

comment on column public.device_heartbeats.device_id is 'Registered device; one row per device';

comment on column public.device_heartbeats.last_seen_at is 'Server receipt time';

comment on column public.device_heartbeats.uptime_seconds is 'Time since boot';

comment on column public.device_heartbeats.wifi_rssi is 'Wi-Fi RSSI, dBm';

comment on column public.device_heartbeats.firmware_version is 'Running firmware';

comment on column public.device_heartbeats.free_heap_bytes is 'Free memory';

comment on column public.device_heartbeats.buffered_readings is 'Queued samples';

create table public.device_configurations (
    device_id text primary key references public.devices(device_id) on delete restrict,
    sampling_interval_seconds integer not null default 60 check (sampling_interval_seconds between 1 and 86400),
    soil_sampling_interval_seconds integer not null default 60 check (soil_sampling_interval_seconds between 1 and 86400),
    upload_interval_seconds integer not null default 60 check (upload_interval_seconds between 1 and 86400),
    heartbeat_interval_seconds integer not null default 30 check (heartbeat_interval_seconds between 1 and 86400),
    config_poll_interval_seconds integer not null default 5 check (config_poll_interval_seconds between 2 and 86400),
    state_update_interval_seconds integer not null default 5 check (state_update_interval_seconds between 1 and 86400),
    control_interval_seconds integer not null default 2 check (control_interval_seconds between 1 and 86400),
    data_collection_enabled boolean not null default true,
    offline_buffer_enabled boolean not null default true,
    temperature_control_enabled boolean not null default false,
    humidity_control_enabled boolean not null default false,
    desired_temperature real not null default 25 check (desired_temperature between 0 and 60),
    desired_humidity real not null default 70 check (desired_humidity between 0 and 100),
    temperature_hysteresis real not null default 1 check (temperature_hysteresis > 0 and temperature_hysteresis <= 10),
    humidity_hysteresis real not null default 3 check (humidity_hysteresis > 0 and humidity_hysteresis <= 20),
    updated_at timestamptz not null default now(),
    check (desired_temperature - temperature_hysteresis >= 0 and desired_temperature + temperature_hysteresis <= 60),
    check (desired_humidity - humidity_hysteresis >= 0)
);

comment on column public.device_configurations.device_id is 'Registered device; one row per device';

comment on column public.device_configurations.sampling_interval_seconds is 'Historical recording; seconds';

comment on column public.device_configurations.soil_sampling_interval_seconds is 'Soil sensor acquisition; seconds';

comment on column public.device_configurations.upload_interval_seconds is 'Historical upload; seconds';

comment on column public.device_configurations.heartbeat_interval_seconds is 'Connectivity reporting; seconds';

comment on column public.device_configurations.config_poll_interval_seconds is 'Configuration retrieval; seconds';

comment on column public.device_configurations.state_update_interval_seconds is 'Live state publication; seconds';

comment on column public.device_configurations.control_interval_seconds is 'Air sampling and control evaluation; seconds';

comment on column public.device_configurations.data_collection_enabled is 'Enable/disable data collection';

comment on column public.device_configurations.offline_buffer_enabled is 'Enable/disable offline buffer';

comment on column public.device_configurations.temperature_control_enabled is 'Enable/disable temperature control';

comment on column public.device_configurations.humidity_control_enabled is 'Enable/disable humidity control';

comment on column public.device_configurations.desired_temperature is 'Temperature target, °C';

comment on column public.device_configurations.desired_humidity is 'Humidity target, %';

comment on column public.device_configurations.temperature_hysteresis is 'Temperature activation offset, °C';

comment on column public.device_configurations.humidity_hysteresis is 'Humidity activation offset, percentage points';

comment on column public.device_configurations.updated_at is 'Server-managed update time';

create table public.device_state (
    device_id text primary key references public.devices(device_id) on delete restrict,
    air_temperature real check (air_temperature between -40 and 125),
    air_humidity real check (air_humidity between 0 and 100),
    soil_temperature real,
    soil_moisture real check (soil_moisture between 0 and 100),
    soil_ec real check (soil_ec >= 0),
    soil_ph real check (soil_ph between 0 and 14),
    soil_nitrogen real check (soil_nitrogen >= 0),
    soil_phosphorus real check (soil_phosphorus >= 0),
    soil_potassium real check (soil_potassium >= 0),
    fan_active boolean not null,
    humidifier_active boolean not null,
    heating_indicator_active boolean not null,
    applied_desired_temperature real not null check (applied_desired_temperature between 0 and 60),
    applied_desired_humidity real not null check (applied_desired_humidity between 0 and 100),
    temperature_control_active boolean not null,
    humidity_control_active boolean not null,
    recorded_at timestamptz not null,
    updated_at timestamptz not null default now()
);

comment on column public.device_state.device_id is 'Registered device; one row per device';

comment on column public.device_state.air_temperature is 'Air temperature, °C';

comment on column public.device_state.air_humidity is 'Air relative humidity, %';

comment on column public.device_state.soil_temperature is 'Soil temperature, °C';

comment on column public.device_state.soil_moisture is 'Soil moisture, % (sensor-specific)';

comment on column public.device_state.soil_ec is 'Conductivity, µS/cm';

comment on column public.device_state.soil_ph is 'Soil pH';

comment on column public.device_state.soil_nitrogen is 'Nitrogen reported concentration, mg/kg';

comment on column public.device_state.soil_phosphorus is 'Phosphorus reported concentration, mg/kg';

comment on column public.device_state.soil_potassium is 'Potassium reported concentration, mg/kg';

comment on column public.device_state.fan_active is 'Cooling fan output';

comment on column public.device_state.humidifier_active is 'Humidifier output';

comment on column public.device_state.heating_indicator_active is 'Heating demand indicator';

comment on column public.device_state.applied_desired_temperature is 'Applied temperature target, °C';

comment on column public.device_state.applied_desired_humidity is 'Applied humidity target, %';

comment on column public.device_state.temperature_control_active is 'Applied control enable flag';

comment on column public.device_state.humidity_control_active is 'Applied control enable flag';

comment on column public.device_state.recorded_at is 'Snapshot time';

comment on column public.device_state.updated_at is 'Server-managed update time';

create index devices_greenhouse_idx on public.devices(greenhouse_id);

create index readings_time_idx on public.sensor_readings(recorded_at desc);

create function public.set_server_timestamp() returns trigger
language plpgsql set search_path = '' as $$
begin
    if TG_TABLE_NAME = 'device_heartbeats' then
        new.last_seen_at := now();
    elsif TG_TABLE_NAME = 'sensor_readings' then
        new.received_at := now();
    else
        new.updated_at := now();
    end if;
    return new;
end;
$$;
revoke all on function public.set_server_timestamp() from public, anon, authenticated;

create trigger stamp_sensor_readings before insert on public.sensor_readings for each row execute function public.set_server_timestamp();

create trigger stamp_device_heartbeats before insert or update on public.device_heartbeats for each row execute function public.set_server_timestamp();

create trigger stamp_device_state before insert or update on public.device_state for each row execute function public.set_server_timestamp();

create trigger stamp_device_configurations before insert or update on public.device_configurations for each row execute function public.set_server_timestamp();

create view public.device_status with (security_invoker = true) as
select d.device_id, d.greenhouse_id, d.device_name, h.last_seen_at,
case when not d.is_active then 'disabled'
     when h.last_seen_at is null then 'never_connected'
     when now() - h.last_seen_at <= make_interval(secs => 2 * coalesce(c.heartbeat_interval_seconds,30)) then 'online'
     when now() - h.last_seen_at <= make_interval(secs => 3 * coalesce(c.heartbeat_interval_seconds,30)) then 'delayed'
     else 'offline' end as connection_status
from public.devices d
left join public.device_heartbeats h using(device_id)
left join public.device_configurations c using(device_id);

alter table public.greenhouses enable row level security;

revoke all on public.greenhouses from public, anon, authenticated;

grant all on public.greenhouses to service_role;

grant select on public.greenhouses to anon, authenticated;

create policy greenhouses_read on public.greenhouses for select to anon, authenticated using (true);

alter table public.devices enable row level security;

revoke all on public.devices from public, anon, authenticated;

grant all on public.devices to service_role;

grant select on public.devices to anon, authenticated;

create policy devices_read on public.devices for select to anon, authenticated using (true);

alter table public.sensor_readings enable row level security;

revoke all on public.sensor_readings from public, anon, authenticated;

grant all on public.sensor_readings to service_role;

grant select on public.sensor_readings to anon, authenticated;

create policy sensor_readings_read on public.sensor_readings for select to anon, authenticated using (true);

grant insert on public.sensor_readings to anon;

create policy sensor_readings_insert on public.sensor_readings for insert to anon with check (exists (select 1 from public.devices d where d.device_id = sensor_readings.device_id and d.is_active));

alter table public.device_heartbeats enable row level security;

revoke all on public.device_heartbeats from public, anon, authenticated;

grant all on public.device_heartbeats to service_role;

grant select on public.device_heartbeats to anon, authenticated;

create policy device_heartbeats_read on public.device_heartbeats for select to anon, authenticated using (true);

grant insert on public.device_heartbeats to anon;

create policy device_heartbeats_insert on public.device_heartbeats for insert to anon with check (exists (select 1 from public.devices d where d.device_id = device_heartbeats.device_id and d.is_active));

grant update on public.device_heartbeats to anon;

create policy device_heartbeats_update on public.device_heartbeats for update to anon using (exists (select 1 from public.devices d where d.device_id = device_heartbeats.device_id and d.is_active)) with check (exists (select 1 from public.devices d where d.device_id = device_heartbeats.device_id and d.is_active));

alter table public.device_configurations enable row level security;

revoke all on public.device_configurations from public, anon, authenticated;

grant all on public.device_configurations to service_role;

grant select on public.device_configurations to anon, authenticated;

create policy device_configurations_read on public.device_configurations for select to anon, authenticated using (true);

alter table public.device_state enable row level security;

revoke all on public.device_state from public, anon, authenticated;

grant all on public.device_state to service_role;

grant select on public.device_state to anon, authenticated;

create policy device_state_read on public.device_state for select to anon, authenticated using (true);

grant insert on public.device_state to anon;

create policy device_state_insert on public.device_state for insert to anon with check (exists (select 1 from public.devices d where d.device_id = device_state.device_id and d.is_active));

grant update on public.device_state to anon;

create policy device_state_update on public.device_state for update to anon using (exists (select 1 from public.devices d where d.device_id = device_state.device_id and d.is_active)) with check (exists (select 1 from public.devices d where d.device_id = device_state.device_id and d.is_active));

grant usage, select on sequence public.sensor_readings_id_seq to anon, service_role;

revoke all on public.device_status from public, anon, authenticated;

grant select on public.device_status to anon, authenticated, service_role;

-- Optional dashboard live updates (included for prototype).
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['device_state','device_heartbeats','device_configurations'] loop
      if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
        execute format('alter publication supabase_realtime add table public.%I',t);
      end if;
    end loop;
  end if;
end $$;

commit;

-- Register a prototype device separately; replace identifiers as needed.

-- with g as (
--   insert into public.greenhouses(name) values ('Greenhouse 001') returning id
-- ), d as (
--   insert into public.devices(device_id,greenhouse_id,device_name)
--   select 'GH000001',id,'Environmental node 001' from g returning device_id
-- ) insert into public.device_configurations(device_id) select device_id from d;
