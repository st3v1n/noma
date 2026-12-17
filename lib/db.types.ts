export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      device_configurations: {
        Row: {
          config_poll_interval_seconds: number
          control_interval_seconds: number
          data_collection_enabled: boolean
          desired_humidity: number
          desired_temperature: number
          device_id: string
          heartbeat_interval_seconds: number
          humidity_control_enabled: boolean
          humidity_hysteresis: number
          offline_buffer_enabled: boolean
          sampling_interval_seconds: number
          soil_sampling_interval_seconds: number
          state_update_interval_seconds: number
          temperature_control_enabled: boolean
          temperature_hysteresis: number
          updated_at: string
          upload_interval_seconds: number
        }
        ComputedFields: never
        Insert: {
          config_poll_interval_seconds?: number
          control_interval_seconds?: number
          data_collection_enabled?: boolean
          desired_humidity?: number
          desired_temperature?: number
          device_id: string
          heartbeat_interval_seconds?: number
          humidity_control_enabled?: boolean
          humidity_hysteresis?: number
          offline_buffer_enabled?: boolean
          sampling_interval_seconds?: number
          soil_sampling_interval_seconds?: number
          state_update_interval_seconds?: number
          temperature_control_enabled?: boolean
          temperature_hysteresis?: number
          updated_at?: string
          upload_interval_seconds?: number
        }
        Update: {
          config_poll_interval_seconds?: number
          control_interval_seconds?: number
          data_collection_enabled?: boolean
          desired_humidity?: number
          desired_temperature?: number
          device_id?: string
          heartbeat_interval_seconds?: number
          humidity_control_enabled?: boolean
          humidity_hysteresis?: number
          offline_buffer_enabled?: boolean
          sampling_interval_seconds?: number
          soil_sampling_interval_seconds?: number
          state_update_interval_seconds?: number
          temperature_control_enabled?: boolean
          temperature_hysteresis?: number
          updated_at?: string
          upload_interval_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "device_configurations_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "device_status"
            referencedColumns: ["device_id"]
          },
          {
            foreignKeyName: "device_configurations_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "devices"
            referencedColumns: ["device_id"]
          },
        ]
      }
      device_heartbeats: {
        Row: {
          buffered_readings: number | null
          device_id: string
          firmware_version: string | null
          free_heap_bytes: number | null
          last_seen_at: string
          uptime_seconds: number | null
          wifi_rssi: number | null
        }
        ComputedFields: never
        Insert: {
          buffered_readings?: number | null
          device_id: string
          firmware_version?: string | null
          free_heap_bytes?: number | null
          last_seen_at?: string
          uptime_seconds?: number | null
          wifi_rssi?: number | null
        }
        Update: {
          buffered_readings?: number | null
          device_id?: string
          firmware_version?: string | null
          free_heap_bytes?: number | null
          last_seen_at?: string
          uptime_seconds?: number | null
          wifi_rssi?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "device_heartbeats_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "device_status"
            referencedColumns: ["device_id"]
          },
          {
            foreignKeyName: "device_heartbeats_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "devices"
            referencedColumns: ["device_id"]
          },
        ]
      }
      device_state: {
        Row: {
          air_humidity: number | null
          air_temperature: number | null
          applied_desired_humidity: number
          applied_desired_temperature: number
          device_id: string
          fan_active: boolean
          heating_indicator_active: boolean
          humidifier_active: boolean
          humidity_control_active: boolean
          recorded_at: string
          soil_ec: number | null
          soil_moisture: number | null
          soil_nitrogen: number | null
          soil_ph: number | null
          soil_phosphorus: number | null
          soil_potassium: number | null
          soil_temperature: number | null
          temperature_control_active: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          air_humidity?: number | null
          air_temperature?: number | null
          applied_desired_humidity: number
          applied_desired_temperature: number
          device_id: string
          fan_active: boolean
          heating_indicator_active: boolean
          humidifier_active: boolean
          humidity_control_active: boolean
          recorded_at: string
          soil_ec?: number | null
          soil_moisture?: number | null
          soil_nitrogen?: number | null
          soil_ph?: number | null
          soil_phosphorus?: number | null
          soil_potassium?: number | null
          soil_temperature?: number | null
          temperature_control_active: boolean
          updated_at?: string
        }
        Update: {
          air_humidity?: number | null
          air_temperature?: number | null
          applied_desired_humidity?: number
          applied_desired_temperature?: number
          device_id?: string
          fan_active?: boolean
          heating_indicator_active?: boolean
          humidifier_active?: boolean
          humidity_control_active?: boolean
          recorded_at?: string
          soil_ec?: number | null
          soil_moisture?: number | null
          soil_nitrogen?: number | null
          soil_ph?: number | null
          soil_phosphorus?: number | null
          soil_potassium?: number | null
          soil_temperature?: number | null
          temperature_control_active?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_state_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "device_status"
            referencedColumns: ["device_id"]
          },
          {
            foreignKeyName: "device_state_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "devices"
            referencedColumns: ["device_id"]
          },
        ]
      }
      devices: {
        Row: {
          created_at: string
          device_id: string
          device_location: string | null
          device_name: string
          greenhouse_id: string
          is_active: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id: string
          device_location?: string | null
          device_name: string
          greenhouse_id: string
          is_active?: boolean
        }
        Update: {
          created_at?: string
          device_id?: string
          device_location?: string | null
          device_name?: string
          greenhouse_id?: string
          is_active?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "devices_greenhouse_id_fkey"
            columns: ["greenhouse_id"]
            isOneToOne: false
            referencedRelation: "greenhouses"
            referencedColumns: ["id"]
          },
        ]
      }
      greenhouses: {
        Row: {
          altitude: number | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          latitude: number | null
          longitude: number | null
          name: string
          timezone: string
        }
        ComputedFields: never
        Insert: {
          altitude?: number | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          name: string
          timezone?: string
        }
        Update: {
          altitude?: number | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          name?: string
          timezone?: string
        }
        Relationships: []
      }
      sensor_readings: {
        Row: {
          air_humidity: number | null
          air_temperature: number | null
          desired_humidity: number
          desired_temperature: number
          device_id: string
          fan_active: boolean
          heating_indicator_active: boolean
          humidifier_active: boolean
          id: number
          received_at: string
          recorded_at: string
          soil_ec: number | null
          soil_moisture: number | null
          soil_nitrogen: number | null
          soil_ph: number | null
          soil_phosphorus: number | null
          soil_potassium: number | null
          soil_temperature: number | null
        }
        ComputedFields: never
        Insert: {
          air_humidity?: number | null
          air_temperature?: number | null
          desired_humidity: number
          desired_temperature: number
          device_id: string
          fan_active: boolean
          heating_indicator_active: boolean
          humidifier_active: boolean
          id?: never
          received_at?: string
          recorded_at: string
          soil_ec?: number | null
          soil_moisture?: number | null
          soil_nitrogen?: number | null
          soil_ph?: number | null
          soil_phosphorus?: number | null
          soil_potassium?: number | null
          soil_temperature?: number | null
        }
        Update: {
          air_humidity?: number | null
          air_temperature?: number | null
          desired_humidity?: number
          desired_temperature?: number
          device_id?: string
          fan_active?: boolean
          heating_indicator_active?: boolean
          humidifier_active?: boolean
          id?: never
          received_at?: string
          recorded_at?: string
          soil_ec?: number | null
          soil_moisture?: number | null
          soil_nitrogen?: number | null
          soil_ph?: number | null
          soil_phosphorus?: number | null
          soil_potassium?: number | null
          soil_temperature?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sensor_readings_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "device_status"
            referencedColumns: ["device_id"]
          },
          {
            foreignKeyName: "sensor_readings_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["device_id"]
          },
        ]
      }
    }
    Views: {
      device_status: {
        Row: {
          connection_status: string | null
          device_id: string | null
          device_name: string | null
          greenhouse_id: string | null
          last_seen_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "devices_greenhouse_id_fkey"
            columns: ["greenhouse_id"]
            isOneToOne: false
            referencedRelation: "greenhouses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
