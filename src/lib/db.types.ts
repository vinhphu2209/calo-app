
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "calo": {
          Tables: {
            "day_portions": {
                  Row: {
                    "created_at": string,"day": string,"eaten_at": string | null,"expression": string | null,"food_id": string,"id": string,"quantity": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day": string,"eaten_at"?: string | null,"expression"?: string | null,"food_id": string,"id"?: string,"quantity": number,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"day"?: string,"eaten_at"?: string | null,"expression"?: string | null,"food_id"?: string,"id"?: string,"quantity"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_day_portions_food"
      columns: ["user_id","food_id"]
isOneToOne: false
      referencedRelation: "foods"
      referencedColumns: ["user_id","id"]
    }
                  ]
                },"foods": {
                  Row: {
                    "archived_at": string | null,"category": Database["calo"]['Enums']["food_category"],"created_at": string,"daily_max": number | null,"id": string,"is_animal": boolean,"name": string,"nutrients": NonNullable<Json>,"price": number | null,"source": Database["calo"]['Enums']["food_source"],"unit": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"category"?: Database["calo"]['Enums']["food_category"],"created_at"?: string,"daily_max"?: number | null,"id"?: string,"is_animal"?: boolean,"name": string,"nutrients"?: NonNullable<Json>,"price"?: number | null,"source"?: Database["calo"]['Enums']["food_source"],"unit": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"category"?: Database["calo"]['Enums']["food_category"],"created_at"?: string,"daily_max"?: number | null,"id"?: string,"is_animal"?: boolean,"name"?: string,"nutrients"?: NonNullable<Json>,"price"?: number | null,"source"?: Database["calo"]['Enums']["food_source"],"unit"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"goals": {
                  Row: {
                    "activity_factor": number,"adjust_pct": number,"created_at": string,"effective_from": string,"fat_pct": number,"mode": Database["calo"]['Enums']["goal_mode"],"protein_per_kg": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_factor": number,"adjust_pct": number,"created_at"?: string,"effective_from": string,"fat_pct": number,"mode": Database["calo"]['Enums']["goal_mode"],"protein_per_kg": number,"user_id"?: string
                  }
                  Update: {
                    "activity_factor"?: number,"adjust_pct"?: number,"created_at"?: string,"effective_from"?: string,"fat_pct"?: number,"mode"?: Database["calo"]['Enums']["goal_mode"],"protein_per_kg"?: number,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "birth_year": number,"created_at": string,"height_cm": number,"sex": Database["calo"]['Enums']["sex"],"targets": NonNullable<Json>,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_year": number,"created_at"?: string,"height_cm": number,"sex"?: Database["calo"]['Enums']["sex"],"targets"?: NonNullable<Json>,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "birth_year"?: number,"created_at"?: string,"height_cm"?: number,"sex"?: Database["calo"]['Enums']["sex"],"targets"?: NonNullable<Json>,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"template_items": {
                  Row: {
                    "food_id": string,"quantity": number,"template_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "food_id": string,"quantity": number,"template_id": string,"user_id"?: string
                  }
                  Update: {
                    "food_id"?: string,"quantity"?: number,"template_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_template_items_food"
      columns: ["user_id","food_id"]
isOneToOne: false
      referencedRelation: "foods"
      referencedColumns: ["user_id","id"]
    },{
      foreignKeyName: "fk_template_items_template"
      columns: ["user_id","template_id"]
isOneToOne: false
      referencedRelation: "templates"
      referencedColumns: ["user_id","id"]
    }
                  ]
                },"templates": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"weights": {
                  Row: {
                    "created_at": string,"day": string,"kg": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day": string,"kg": number,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"day"?: string,"kg"?: number,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "fn_add_planned":
{ Args: { "p_day": string,"p_items": Json }; Returns: number
                           },
"fn_import_portions":
{ Args: { "p_portions": Json }; Returns: number
                           },
"fn_save_food_day":
{ Args: { "p_day": string,"p_food_id": string,"p_portions": Json }; Returns: undefined
                           },
"fn_save_template":
{ Args: { "p_items": Json,"p_name": string }; Returns: string
                           }
          }
          Enums: {
            "food_category": "protein"|"carbs"|"fat"|"vegetable"|"fruit"|"supplement"|"other","food_source": "manual"|"ai"|"import","goal_mode": "cut"|"maintain"|"bulk","sex": "male"|"female"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "calo">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "calo": {
          Enums: {
            "food_category": ["protein", "carbs", "fat", "vegetable", "fruit", "supplement", "other"],"food_source": ["manual", "ai", "import"],"goal_mode": ["cut", "maintain", "bulk"],"sex": ["male", "female"]
          }
        }
} as const
