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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      materials: {
        Row: {
          created_at: string
          id: number
          name: string
          price: number
          stock: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          name: string
          price: number
          stock?: number
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: never
          name?: string
          price?: number
          stock?: number
          user_id?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: number
          order_id: number
          processing_time: number
          product_id: number | null
          product_name: string
          quantity: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          order_id: number
          processing_time: number
          product_id?: number | null
          product_name: string
          quantity: number
          unit_price: number
        }
        Update: {
          created_at?: string
          id?: never
          order_id?: number
          processing_time?: number
          product_id?: number | null
          product_name?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_materials: {
        Row: {
          amount: number
          created_at: string
          id: number
          material_id: number
          order_id: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: never
          material_id: number
          order_id: number
        }
        Update: {
          amount?: number
          created_at?: string
          id?: never
          material_id?: number
          order_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_materials_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_materials_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_yarns: {
        Row: {
          created_at: string
          amount: number
          id: number
          order_id: number
          yarn_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          amount: number
          id?: never
          order_id: number
          yarn_id: number
        }
        Update: {
          created_at?: string
          amount?: number
          id?: never
          order_id?: number
          yarn_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_yarns_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_yarns_yarn_id_fkey"
            columns: ["yarn_id"]
            isOneToOne: false
            referencedRelation: "yarns"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          customer_address: string | null
          customer_contact: string
          customer_name: string
          deadline: string | null
          estimated_send_date: string
          id: number
          order_date: string
          shipping_id: number | null
          shipping_name: string | null
          shipping_price: number
          status: string
          user_id: string
          work_hours_per_day: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_address?: string | null
          customer_contact: string
          customer_name: string
          deadline?: string | null
          estimated_send_date: string
          id?: never
          order_date: string
          shipping_id?: number | null
          shipping_name?: string | null
          shipping_price?: number
          status?: string
          user_id?: string
          work_hours_per_day?: number
        }
        Update: {
          created_at?: string
          customer_address?: string | null
          customer_contact?: string
          customer_name?: string
          deadline?: string | null
          estimated_send_date?: string
          id?: never
          order_date?: string
          shipping_id?: number | null
          shipping_name?: string | null
          shipping_price?: number
          status?: string
          user_id?: string
          work_hours_per_day?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_shipping_id_fkey"
            columns: ["shipping_id"]
            isOneToOne: false
            referencedRelation: "shippings"
            referencedColumns: ["id"]
          },
        ]
      }
      patterns: {
        Row: {
          created_at: string
          id: number
          pattern: string
          product_id: number
          type: Database["public"]["Enums"]["pattern_type"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          pattern: string
          product_id: number
          type: Database["public"]["Enums"]["pattern_type"]
        }
        Update: {
          created_at?: string
          id?: never
          pattern?: string
          product_id?: number
          type?: Database["public"]["Enums"]["pattern_type"]
        }
        Relationships: [
          {
            foreignKeyName: "patterns_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_materials: {
        Row: {
          amount: number
          created_at: string
          id: number
          material_id: number
          product_id: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: never
          material_id: number
          product_id: number
        }
        Update: {
          amount?: number
          created_at?: string
          id?: never
          material_id?: number
          product_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_materials_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_materials_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_yarns: {
        Row: {
          created_at: string
          amount: number
          id: number
          product_id: number
          yarn_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          amount: number
          id?: never
          product_id: number
          yarn_id: number
        }
        Update: {
          created_at?: string
          amount?: number
          id?: never
          product_id?: number
          yarn_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_yarns_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_yarns_yarn_id_fkey"
            columns: ["yarn_id"]
            isOneToOne: false
            referencedRelation: "yarns"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          created_at: string
          hour_rate: number
          id: number
          image: string | null
          name: string
          percentage_profit: number
          processing_time: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hour_rate: number
          id?: never
          image?: string | null
          name: string
          percentage_profit: number
          processing_time: number
          user_id?: string
        }
        Update: {
          created_at?: string
          hour_rate?: number
          id?: never
          image?: string | null
          name?: string
          percentage_profit?: number
          processing_time?: number
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          business_name: string
          created_at: string
          id: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          business_name: string
          created_at?: string
          id?: string
          whatsapp: string
        }
        Update: {
          business_name?: string
          created_at?: string
          id?: string
          whatsapp?: string
        }
        Relationships: []
      }
      shippings: {
        Row: {
          created_at: string
          description: string | null
          id: number
          name: string
          price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: never
          name: string
          price: number
          user_id?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: never
          name?: string
          price?: number
          user_id?: string
        }
        Relationships: []
      }
      yarns: {
        Row: {
          code: string
          color: string
          created_at: string
          id: number
          merk: string
          price_per_ball: number
          stock: number
          type: string
          user_id: string
          weight_per_ball: number
        }
        ComputedFields: never
        Insert: {
          code: string
          color: string
          created_at?: string
          id?: never
          merk: string
          price_per_ball: number
          stock?: number
          type: string
          user_id?: string
          weight_per_ball: number
        }
        Update: {
          code?: string
          color?: string
          created_at?: string
          id?: never
          merk?: string
          price_per_ball?: number
          stock?: number
          type?: string
          user_id?: string
          weight_per_ball?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_order: {
        Args: {
          p_customer_address: string
          p_customer_contact: string
          p_customer_name: string
          p_deadline: string
          p_estimated_send_date: string
          p_items: Json
          p_order_date: string
          p_shipping_id: number
          p_work_hours_per_day: number
        }
        Returns: number
      }
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      delete_order: {
        Args: { p_order_id: number; p_return_stock: boolean }
        Returns: undefined
      }
      admin_delete_user: { Args: { p_user: string }; Returns: undefined }
      admin_list_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          business_name: string | null
          created_at: string
          email: string
          id: string
          last_sign_in_at: string | null
          role: string
          whatsapp: string | null
        }[]
      }
      admin_save_profile: {
        Args: { p_business_name: string; p_user: string; p_whatsapp: string }
        Returns: undefined
      }
      app_role: { Args: Record<PropertyKey, never>; Returns: string }
      profile_conflicts: {
        Args: { p_business_name: string; p_whatsapp: string }
        Returns: string[]
      }
      save_product: {
        Args: {
          p_hour_rate: number
          p_id: number
          p_image: string
          p_materials: Json
          p_name: string
          p_new_patterns: Json
          p_percentage_profit: number
          p_processing_time: number
          p_removed_patterns: number[]
          p_yarns: Json
        }
        Returns: Json
      }
    }
    Enums: {
      pattern_type: "image" | "pdf" | "text" | "link"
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
  public: {
    Enums: {
      pattern_type: ["image", "pdf", "text", "link"],
    },
  },
} as const
