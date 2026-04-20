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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      cambio: {
        Row: {
          created_at: string
          data: string
          fonte: string | null
          id: string
          moeda: string
          observacao: string | null
          ptax_estimada: number | null
          ptax_realizada: number | null
        }
        Insert: {
          created_at?: string
          data: string
          fonte?: string | null
          id?: string
          moeda?: string
          observacao?: string | null
          ptax_estimada?: number | null
          ptax_realizada?: number | null
        }
        Update: {
          created_at?: string
          data?: string
          fonte?: string | null
          id?: string
          moeda?: string
          observacao?: string | null
          ptax_estimada?: number | null
          ptax_realizada?: number | null
        }
        Relationships: []
      }
      categorias: {
        Row: {
          categoria_id: string
          created_at: string
          depara_csv: string | null
          id: string
          nome: string
          tipo_evento: string
        }
        Insert: {
          categoria_id: string
          created_at?: string
          depara_csv?: string | null
          id?: string
          nome: string
          tipo_evento?: string
        }
        Update: {
          categoria_id?: string
          created_at?: string
          depara_csv?: string | null
          id?: string
          nome?: string
          tipo_evento?: string
        }
        Relationships: []
      }
      etapas_modelo: {
        Row: {
          created_at: string
          desembaraco_saida_dias: number
          dias_desembaraco: number
          dias_preparacao: number
          ett_dias: number
          id: string
          nome: string
          transporte_nacional_dias: number
        }
        Insert: {
          created_at?: string
          desembaraco_saida_dias?: number
          dias_desembaraco?: number
          dias_preparacao?: number
          ett_dias?: number
          id?: string
          nome: string
          transporte_nacional_dias?: number
        }
        Update: {
          created_at?: string
          desembaraco_saida_dias?: number
          dias_desembaraco?: number
          dias_preparacao?: number
          ett_dias?: number
          id?: string
          nome?: string
          transporte_nacional_dias?: number
        }
        Relationships: []
      }
      eventos_financeiros: {
        Row: {
          categoria_id: string | null
          competencia: string | null
          created_at: string
          data_liquidacao: string | null
          descricao: string | null
          etiqueta: string | null
          evento_key: string
          fornecedor_id: string | null
          id: string
          importacao_id: string
          numero_pedido: string | null
          pago: boolean
          parcela_n: number | null
          valor_brl: number
          vencimento: string | null
        }
        Insert: {
          categoria_id?: string | null
          competencia?: string | null
          created_at?: string
          data_liquidacao?: string | null
          descricao?: string | null
          etiqueta?: string | null
          evento_key: string
          fornecedor_id?: string | null
          id?: string
          importacao_id: string
          numero_pedido?: string | null
          pago?: boolean
          parcela_n?: number | null
          valor_brl?: number
          vencimento?: string | null
        }
        Update: {
          categoria_id?: string | null
          competencia?: string | null
          created_at?: string
          data_liquidacao?: string | null
          descricao?: string | null
          etiqueta?: string | null
          evento_key?: string
          fornecedor_id?: string | null
          id?: string
          importacao_id?: string
          numero_pedido?: string | null
          pago?: boolean
          parcela_n?: number | null
          valor_brl?: number
          vencimento?: string | null
        }
        Relationships: []
      }
      formas_pagamento: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          forma_id: string
          id: string
          nome: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          forma_id: string
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          forma_id?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      fornecedores: {
        Row: {
          ativo: boolean
          created_at: string
          fornecedor_id: string
          id: string
          limite_credito: number
          nome: string
          tipo: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          fornecedor_id: string
          id?: string
          limite_credito?: number
          nome: string
          tipo?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          fornecedor_id?: string
          id?: string
          limite_credito?: number
          nome?: string
          tipo?: string
        }
        Relationships: []
      }
      grupo_desembaraco: {
        Row: {
          aliquota_afrmm: number
          aliquota_armazenagem: number
          aliquota_cofins: number
          aliquota_icms: number
          aliquota_ii: number
          aliquota_ipi: number
          aliquota_pis: number
          base_calculo: string
          created_at: string
          descricao: string
          grupo_id: string
          id: string
          valor_capatazia: number
          valor_despachante: number
          valor_outros: number
          valor_siscomex: number
        }
        Insert: {
          aliquota_afrmm?: number
          aliquota_armazenagem?: number
          aliquota_cofins?: number
          aliquota_icms?: number
          aliquota_ii?: number
          aliquota_ipi?: number
          aliquota_pis?: number
          base_calculo?: string
          created_at?: string
          descricao: string
          grupo_id: string
          id?: string
          valor_capatazia?: number
          valor_despachante?: number
          valor_outros?: number
          valor_siscomex?: number
        }
        Update: {
          aliquota_afrmm?: number
          aliquota_armazenagem?: number
          aliquota_cofins?: number
          aliquota_icms?: number
          aliquota_ii?: number
          aliquota_ipi?: number
          aliquota_pis?: number
          base_calculo?: string
          created_at?: string
          descricao?: string
          grupo_id?: string
          id?: string
          valor_capatazia?: number
          valor_despachante?: number
          valor_outros?: number
          valor_siscomex?: number
        }
        Relationships: []
      }
      importacao_itens: {
        Row: {
          created_at: string | null
          id: string
          importacao_id: string | null
          margem_estimada_percentual: number | null
          preco_unitario_moeda: number
          preco_venda_estimado_brl: number | null
          produto_id: string | null
          quantidade: number
        }
        Insert: {
          created_at?: string | null
          id?: string
          importacao_id?: string | null
          margem_estimada_percentual?: number | null
          preco_unitario_moeda: number
          preco_venda_estimado_brl?: number | null
          produto_id?: string | null
          quantidade: number
        }
        Update: {
          created_at?: string | null
          id?: string
          importacao_id?: string | null
          margem_estimada_percentual?: number | null
          preco_unitario_moeda?: number
          preco_venda_estimado_brl?: number | null
          produto_id?: string | null
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "importacao_itens_importacao_id_fkey"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "importacoes"
            referencedColumns: ["importacao_id"]
          },
          {
            foreignKeyName: "importacao_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      importacoes: {
        Row: {
          adiantamento_ativo: boolean
          adiantamento_forma_id: string | null
          adiantamento_percentual: number
          adiantamento_regra_id: string | null
          bl_pre_pos: string
          bl_prev: string | null
          cif_pagamento_separado: boolean
          created_at: string
          data_pedido: string | null
          data_pedido_real: string | null
          desembaraco_forma_id: string | null
          desembaraco_fornecedor_id: string | null
          desembaraco_prev: string | null
          desembaraco_real: string | null
          desembaraco_regra_id: string | null
          desembaraco_saida_dias: number
          desembaraco_saida_prev: string | null
          desembaraco_saida_real: string | null
          detalhamento: string | null
          dias_desembaraco: number
          dias_preparacao: number
          embarque_prev: string | null
          embarque_real: string | null
          eta_prev: string | null
          eta_real: string | null
          ett_dias: number
          fornecedor_id: string | null
          frete_fornecedor_id: string | null
          frete_int_forma_id: string | null
          frete_int_fornecedor_id: string | null
          frete_nac_forma_id: string | null
          frete_nac_fornecedor_id: string | null
          frete_regra_id: string | null
          grupo_desembaraco_id: string | null
          id: string
          importacao_id: string
          inicio_vendas_prev: string | null
          liberado_prev: string | null
          liberado_real: string | null
          moeda: string
          numero_pedido: string | null
          preparacao_prev: string | null
          preparacao_real: string | null
          recebido_prev: string | null
          recebido_real: string | null
          saldo_forma_id: string | null
          saldo_regra_id: string | null
          status: string
          tipo_frete: string
          transporte_fornecedor_id: string | null
          transporte_nacional_dias: number
          transporte_regra_id: string | null
          updated_at: string
          valor_desembaraco_brl: number
          valor_frete_moeda: number
          valor_frete_nac_brl: number
          valor_pedido_moeda: number
        }
        Insert: {
          adiantamento_ativo?: boolean
          adiantamento_forma_id?: string | null
          adiantamento_percentual?: number
          adiantamento_regra_id?: string | null
          bl_pre_pos?: string
          bl_prev?: string | null
          cif_pagamento_separado?: boolean
          created_at?: string
          data_pedido?: string | null
          data_pedido_real?: string | null
          desembaraco_forma_id?: string | null
          desembaraco_fornecedor_id?: string | null
          desembaraco_prev?: string | null
          desembaraco_real?: string | null
          desembaraco_regra_id?: string | null
          desembaraco_saida_dias?: number
          desembaraco_saida_prev?: string | null
          desembaraco_saida_real?: string | null
          detalhamento?: string | null
          dias_desembaraco?: number
          dias_preparacao?: number
          embarque_prev?: string | null
          embarque_real?: string | null
          eta_prev?: string | null
          eta_real?: string | null
          ett_dias?: number
          fornecedor_id?: string | null
          frete_fornecedor_id?: string | null
          frete_int_forma_id?: string | null
          frete_int_fornecedor_id?: string | null
          frete_nac_forma_id?: string | null
          frete_nac_fornecedor_id?: string | null
          frete_regra_id?: string | null
          grupo_desembaraco_id?: string | null
          id?: string
          importacao_id: string
          inicio_vendas_prev?: string | null
          liberado_prev?: string | null
          liberado_real?: string | null
          moeda?: string
          numero_pedido?: string | null
          preparacao_prev?: string | null
          preparacao_real?: string | null
          recebido_prev?: string | null
          recebido_real?: string | null
          saldo_forma_id?: string | null
          saldo_regra_id?: string | null
          status?: string
          tipo_frete?: string
          transporte_fornecedor_id?: string | null
          transporte_nacional_dias?: number
          transporte_regra_id?: string | null
          updated_at?: string
          valor_desembaraco_brl?: number
          valor_frete_moeda?: number
          valor_frete_nac_brl?: number
          valor_pedido_moeda?: number
        }
        Update: {
          adiantamento_ativo?: boolean
          adiantamento_forma_id?: string | null
          adiantamento_percentual?: number
          adiantamento_regra_id?: string | null
          bl_pre_pos?: string
          bl_prev?: string | null
          cif_pagamento_separado?: boolean
          created_at?: string
          data_pedido?: string | null
          data_pedido_real?: string | null
          desembaraco_forma_id?: string | null
          desembaraco_fornecedor_id?: string | null
          desembaraco_prev?: string | null
          desembaraco_real?: string | null
          desembaraco_regra_id?: string | null
          desembaraco_saida_dias?: number
          desembaraco_saida_prev?: string | null
          desembaraco_saida_real?: string | null
          detalhamento?: string | null
          dias_desembaraco?: number
          dias_preparacao?: number
          embarque_prev?: string | null
          embarque_real?: string | null
          eta_prev?: string | null
          eta_real?: string | null
          ett_dias?: number
          fornecedor_id?: string | null
          frete_fornecedor_id?: string | null
          frete_int_forma_id?: string | null
          frete_int_fornecedor_id?: string | null
          frete_nac_forma_id?: string | null
          frete_nac_fornecedor_id?: string | null
          frete_regra_id?: string | null
          grupo_desembaraco_id?: string | null
          id?: string
          importacao_id?: string
          inicio_vendas_prev?: string | null
          liberado_prev?: string | null
          liberado_real?: string | null
          moeda?: string
          numero_pedido?: string | null
          preparacao_prev?: string | null
          preparacao_real?: string | null
          recebido_prev?: string | null
          recebido_real?: string | null
          saldo_forma_id?: string | null
          saldo_regra_id?: string | null
          status?: string
          tipo_frete?: string
          transporte_fornecedor_id?: string | null
          transporte_nacional_dias?: number
          transporte_regra_id?: string | null
          updated_at?: string
          valor_desembaraco_brl?: number
          valor_frete_moeda?: number
          valor_frete_nac_brl?: number
          valor_pedido_moeda?: number
        }
        Relationships: [
          {
            foreignKeyName: "importacoes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["fornecedor_id"]
          },
        ]
      }
      produtos: {
        Row: {
          codigo_item: string
          created_at: string | null
          descricao: string
          id: string
          moeda: string
          ncm: string | null
          preco_compra_padrao: number | null
        }
        Insert: {
          codigo_item: string
          created_at?: string | null
          descricao: string
          id?: string
          moeda?: string
          ncm?: string | null
          preco_compra_padrao?: number | null
        }
        Update: {
          codigo_item?: string
          created_at?: string | null
          descricao?: string
          id?: string
          moeda?: string
          ncm?: string | null
          preco_compra_padrao?: number | null
        }
        Relationships: []
      }
      recebiveis: {
        Row: {
          competencia: string | null
          created_at: string
          descricao: string | null
          id: string
          importacao_id: string
          valor_brl: number
          vencimento: string | null
        }
        Insert: {
          competencia?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          importacao_id: string
          valor_brl?: number
          vencimento?: string | null
        }
        Update: {
          competencia?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          importacao_id?: string
          valor_brl?: number
          vencimento?: string | null
        }
        Relationships: []
      }
      regras_pagamento: {
        Row: {
          created_at: string
          forma_id: string
          id: string
          momento_base: string
          observacao: string | null
          regra_id: string
        }
        Insert: {
          created_at?: string
          forma_id: string
          id?: string
          momento_base?: string
          observacao?: string | null
          regra_id: string
        }
        Update: {
          created_at?: string
          forma_id?: string
          id?: string
          momento_base?: string
          observacao?: string | null
          regra_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "regras_pagamento_forma_id_fkey"
            columns: ["forma_id"]
            isOneToOne: false
            referencedRelation: "formas_pagamento"
            referencedColumns: ["forma_id"]
          },
        ]
      }
      regras_pagamento_parcelas: {
        Row: {
          created_at: string
          dias_apos: number
          id: string
          parcela_n: number
          percentual: number | null
          regra_id: string
          valor_fixo_brl: number | null
        }
        Insert: {
          created_at?: string
          dias_apos?: number
          id?: string
          parcela_n: number
          percentual?: number | null
          regra_id: string
          valor_fixo_brl?: number | null
        }
        Update: {
          created_at?: string
          dias_apos?: number
          id?: string
          parcela_n?: number
          percentual?: number | null
          regra_id?: string
          valor_fixo_brl?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "regras_pagamento_parcelas_regra_id_fkey"
            columns: ["regra_id"]
            isOneToOne: false
            referencedRelation: "regras_pagamento"
            referencedColumns: ["regra_id"]
          },
        ]
      }
      vendas_previsao: {
        Row: {
          created_at: string
          distrib_m0: number
          distrib_m1: number
          distrib_m2: number
          distrib_m3: number
          distrib_m4: number
          distrib_m5: number
          id: string
          importacao_id: string
          markup_percentual: number
          perc_120d: number
          perc_30d: number
          perc_60d: number
          perc_90d: number
          perc_avista: number
        }
        Insert: {
          created_at?: string
          distrib_m0?: number
          distrib_m1?: number
          distrib_m2?: number
          distrib_m3?: number
          distrib_m4?: number
          distrib_m5?: number
          id?: string
          importacao_id: string
          markup_percentual?: number
          perc_120d?: number
          perc_30d?: number
          perc_60d?: number
          perc_90d?: number
          perc_avista?: number
        }
        Update: {
          created_at?: string
          distrib_m0?: number
          distrib_m1?: number
          distrib_m2?: number
          distrib_m3?: number
          distrib_m4?: number
          distrib_m5?: number
          id?: string
          importacao_id?: string
          markup_percentual?: number
          perc_120d?: number
          perc_30d?: number
          perc_60d?: number
          perc_90d?: number
          perc_avista?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
