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
  public: {
    Tables: {
      account_tags: {
        Row: {
          account_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          tag_id: string
        }
        Update: {
          account_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_tags_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_tags_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          bank: string
          id: string
          label: string | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          bank: string
          id: string
          label?: string | null
          type?: string | null
        }
        Update: {
          bank?: string
          id?: string
          label?: string | null
          type?: string | null
        }
        Relationships: []
      }
      categories: {
        Row: {
          color: number | null
          color_hex: string | null
          disabled: boolean
          icon: string
          id: string
          monthly_budget_egp: number | null
          name: string
          name_ar: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          color?: number | null
          color_hex?: string | null
          disabled?: boolean
          icon?: string
          id?: string
          monthly_budget_egp?: number | null
          name: string
          name_ar?: string | null
          type?: string
        }
        Update: {
          color?: number | null
          color_hex?: string | null
          disabled?: boolean
          icon?: string
          id?: string
          monthly_budget_egp?: number | null
          name?: string
          name_ar?: string | null
          type?: string
        }
        Relationships: []
      }
      category_tags: {
        Row: {
          category_id: string
          id: number
          since: string | null
          tag_id: string
          until: string | null
        }
        ComputedFields: never
        Insert: {
          category_id: string
          id?: never
          since?: string | null
          tag_id: string
          until?: string | null
        }
        Update: {
          category_id?: string
          id?: never
          since?: string | null
          tag_id?: string
          until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "category_tags_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      checkins: {
        Row: {
          changed: number
          done_at: string | null
          reviewed: number
          week_start: string
        }
        ComputedFields: never
        Insert: {
          changed?: number
          done_at?: string | null
          reviewed?: number
          week_start: string
        }
        Update: {
          changed?: number
          done_at?: string | null
          reviewed?: number
          week_start?: string
        }
        Relationships: []
      }
      fx_rates: {
        Row: {
          currency: string
          egp_per_unit: number
          month: string
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          currency: string
          egp_per_unit: number
          month: string
          source: string
          updated_at?: string
        }
        Update: {
          currency?: string
          egp_per_unit?: number
          month?: string
          source?: string
          updated_at?: string
        }
        Relationships: []
      }
      merchant_aliases: {
        Row: {
          id: string
          merchant_id: string
        }
        ComputedFields: never
        Insert: {
          id: string
          merchant_id: string
        }
        Update: {
          id?: string
          merchant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_aliases_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_aliases_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "v_merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_aliases_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "v_review"
            referencedColumns: ["merchant_id"]
          },
        ]
      }
      merchants: {
        Row: {
          app_domain: string | null
          category_id: string
          category_source: string
          created_at: string
          display_name: string | null
          id: string
          logo_checked_at: string | null
          logo_data: string | null
          not_subscription: boolean
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          app_domain?: string | null
          category_id?: string
          category_source?: string
          created_at?: string
          display_name?: string | null
          id: string
          logo_checked_at?: string | null
          logo_data?: string | null
          not_subscription?: boolean
          notes?: string | null
        }
        Update: {
          app_domain?: string | null
          category_id?: string
          category_source?: string
          created_at?: string
          display_name?: string | null
          id?: string
          logo_checked_at?: string | null
          logo_data?: string | null
          not_subscription?: boolean
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "merchants_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_letters: {
        Row: {
          body: string
          created_at: string
          lang: string
          month: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          lang: string
          month: string
        }
        Update: {
          body?: string
          created_at?: string
          lang?: string
          month?: string
        }
        Relationships: []
      }
      raw_sms: {
        Row: {
          body: string | null
          id: string
          parsed: boolean
          received_at: string
          sender: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          id: string
          parsed?: boolean
          received_at: string
          sender: string
        }
        Update: {
          body?: string | null
          id?: string
          parsed?: boolean
          received_at?: string
          sender?: string
        }
        Relationships: []
      }
      rules: {
        Row: {
          category_id: string
          id: number
          note: string | null
          pattern: string
          priority: number
        }
        ComputedFields: never
        Insert: {
          category_id: string
          id?: never
          note?: string | null
          pattern: string
          priority?: number
        }
        Update: {
          category_id?: string
          id?: never
          note?: string | null
          pattern?: string
          priority?: number
        }
        Relationships: [
          {
            foreignKeyName: "rules_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          default_currency: string
          features: NonNullable<Json>
          id: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          default_currency?: string
          features?: NonNullable<Json>
          id?: boolean
          updated_at?: string
        }
        Update: {
          default_currency?: string
          features?: NonNullable<Json>
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      subscription_links: {
        Row: {
          amount: number
          app_domain: string | null
          category_id: string | null
          currency: string
          cycle: string | null
          id: number
          logo_checked_at: string | null
          logo_data: string | null
          merchant_id: string | null
          name: string
          next_renewal: string | null
          note: string | null
          plan: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          app_domain?: string | null
          category_id?: string | null
          currency: string
          cycle?: string | null
          id?: never
          logo_checked_at?: string | null
          logo_data?: string | null
          merchant_id?: string | null
          name: string
          next_renewal?: string | null
          note?: string | null
          plan?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          app_domain?: string | null
          category_id?: string | null
          currency?: string
          cycle?: string | null
          id?: never
          logo_checked_at?: string | null
          logo_data?: string | null
          merchant_id?: string | null
          name?: string
          next_renewal?: string | null
          note?: string | null
          plan?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_links_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_links_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_links_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "v_merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_links_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "v_review"
            referencedColumns: ["merchant_id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          account_id: string | null
          amount: number | null
          charges: number | null
          currency: string | null
          cycle: string | null
          first_charge: string | null
          id: string
          last_charge: string | null
          merchant_id: string | null
          monthly_cost: number | null
          next_renewal: string | null
          per_cycle: number | null
          previous_price: number | null
          status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount?: number | null
          charges?: number | null
          currency?: string | null
          cycle?: string | null
          first_charge?: string | null
          id: string
          last_charge?: string | null
          merchant_id?: string | null
          monthly_cost?: number | null
          next_renewal?: string | null
          per_cycle?: number | null
          previous_price?: number | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          amount?: number | null
          charges?: number | null
          currency?: string | null
          cycle?: string | null
          first_charge?: string | null
          id?: string
          last_charge?: string | null
          merchant_id?: string | null
          monthly_cost?: number | null
          next_renewal?: string | null
          per_cycle?: number | null
          previous_price?: number | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "v_merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "v_review"
            referencedColumns: ["merchant_id"]
          },
        ]
      }
      tag_ranges: {
        Row: {
          id: string
          since: string
          tag_id: string
          until: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          since: string
          tag_id: string
          until: string
        }
        Update: {
          id?: string
          since?: string
          tag_id?: string
          until?: string
        }
        Relationships: [
          {
            foreignKeyName: "tag_ranges_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          color: number
          color_hex: string | null
          created_at: string
          disabled: boolean
          id: string
          name: string
          name_ar: string
        }
        ComputedFields: never
        Insert: {
          color: number
          color_hex?: string | null
          created_at?: string
          disabled?: boolean
          id?: string
          name: string
          name_ar: string
        }
        Update: {
          color?: number
          color_hex?: string | null
          created_at?: string
          disabled?: boolean
          id?: string
          name?: string
          name_ar?: string
        }
        Relationships: []
      }
      transaction_tag_exclusions: {
        Row: {
          created_at: string
          tag_id: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          tag_id: string
          transaction_id: string
        }
        Update: {
          created_at?: string
          tag_id?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transaction_tag_exclusions_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_tag_exclusions_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_tag_exclusions_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "v_spending"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_tag_exclusions_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "v_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_tags: {
        Row: {
          created_at: string
          tag_id: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          tag_id: string
          transaction_id: string
        }
        Update: {
          created_at?: string
          tag_id?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transaction_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_tags_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_tags_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "v_spending"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_tags_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "v_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string | null
          amount: number
          amount_egp: number | null
          bank: string
          bank_values: NonNullable<Json>
          category_override: string | null
          currency: string
          description: string | null
          fee_egp: number | null
          fx_rate: number | null
          fx_source: string | null
          hidden: boolean
          id: string
          kind: string
          merchant_id: string | null
          note: string | null
          occurred_at: string
          sms_id: string | null
          source: string
          statement_batch: string | null
          statement_ref: string | null
          subscription_link_id: number | null
          subscription_link_source: string
          reviewed: boolean
          worth_it: boolean | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          amount_egp?: never
          bank: string
          bank_values?: NonNullable<Json>
          category_override?: string | null
          currency: string
          description?: string | null
          fee_egp?: number | null
          fx_rate?: number | null
          fx_source?: string | null
          hidden?: boolean
          id?: string
          kind: string
          merchant_id?: string | null
          note?: string | null
          occurred_at: string
          sms_id?: never
          source?: string
          statement_batch?: string | null
          statement_ref?: string | null
          subscription_link_id?: number | null
          subscription_link_source?: string
          reviewed?: boolean
          worth_it?: boolean | null
        }
        Update: {
          account_id?: string | null
          amount?: number
          amount_egp?: never
          bank?: string
          bank_values?: NonNullable<Json>
          category_override?: string | null
          currency?: string
          description?: string | null
          fee_egp?: number | null
          fx_rate?: number | null
          fx_source?: string | null
          hidden?: boolean
          id?: string
          kind?: string
          merchant_id?: string | null
          note?: string | null
          occurred_at?: string
          sms_id?: never
          source?: string
          statement_batch?: string | null
          statement_ref?: string | null
          subscription_link_id?: number | null
          subscription_link_source?: string
          reviewed?: boolean
          worth_it?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_category_override_fkey"
            columns: ["category_override"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "v_merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "v_review"
            referencedColumns: ["merchant_id"]
          },
          {
            foreignKeyName: "transactions_sms_id_fkey"
            columns: ["sms_id"]
            isOneToOne: false
            referencedRelation: "raw_sms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_subscription_link_id_fkey"
            columns: ["subscription_link_id"]
            isOneToOne: false
            referencedRelation: "subscription_links"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_accounts: {
        Row: {
          bank: string | null
          id: string | null
          label: string | null
          last_seen: string | null
          spent_egp: number | null
          tag_ids: string[] | null
          tx_count: number | null
          type: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_merchants: {
        Row: {
          app_domain: string | null
          category_id: string | null
          category_source: string | null
          display_name: string | null
          id: string | null
          last_seen: string | null
          logo_data: string | null
          not_subscription: boolean | null
          spent_egp: number | null
          tx_count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "merchants_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      v_month_rates: {
        Row: {
          egp_per_usd: number | null
          estimated: boolean | null
          month: string | null
          rate_month: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_monthly_regret: {
        Row: {
          category_id: string | null
          month: string | null
          regret_egp: number | null
          tx_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_monthly_summary: {
        Row: {
          category_id: string | null
          category_name: string | null
          foreign_net_egp: number | null
          month: string | null
          spent_egp: number | null
          tx_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_monthly_totals: {
        Row: {
          card_egp: number | null
          card_repayments_egp: number | null
          cash_spent_egp: number | null
          cash_withdrawn_egp: number | null
          fee_count: number | null
          fees_egp: number | null
          foreign_count: number | null
          foreign_egp: number | null
          foreign_pending: Json | null
          foreign_pending_count: number | null
          installments_egp: number | null
          month: string | null
          refunds_egp: number | null
          salary_egp: number | null
          spent_egp: number | null
          subscriptions_egp: number | null
          transfers_in_egp: number | null
          transfers_out_egp: number | null
          transfers_spent_egp: number | null
          tx_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_review: {
        Row: {
          example_sms: string | null
          last_seen: string | null
          merchant_id: string | null
          total_egp: number | null
          tx_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_spending: {
        Row: {
          account_id: string | null
          amount: number | null
          amount_egp: number | null
          bank: string | null
          category_id: string | null
          category_name: string | null
          category_override: string | null
          category_type: string | null
          currency: string | null
          description: string | null
          fx_rate: number | null
          fx_source: string | null
          id: string | null
          kind: string | null
          merchant_id: string | null
          month: string | null
          note: string | null
          occurred_at: string | null
          rate_pending: boolean | null
          sms_id: string | null
          source: string | null
          spend_amount: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_category_override_fkey"
            columns: ["category_override"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "v_merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "v_review"
            referencedColumns: ["merchant_id"]
          },
          {
            foreignKeyName: "transactions_sms_id_fkey"
            columns: ["sms_id"]
            isOneToOne: false
            referencedRelation: "raw_sms"
            referencedColumns: ["id"]
          },
        ]
      }
      v_transactions: {
        Row: {
          account_id: string | null
          amount: number | null
          amount_egp: number | null
          bank: string | null
          bank_values: Json | null
          category_id: string | null
          category_override: string | null
          currency: string | null
          description: string | null
          edited: boolean | null
          excluded_tag_ids: string[] | null
          fx_rate: number | null
          fx_source: string | null
          id: string | null
          inherited_tag_ids: string[] | null
          is_spend: boolean | null
          kind: string | null
          merchant_id: string | null
          month: string | null
          note: string | null
          occurred_at: string | null
          rate_pending: boolean | null
          sms_id: string | null
          source: string | null
          spend_amount: number | null
          subscription_link_id: number | null
          subscription_link_source: string | null
          tag_ids: string[] | null
          reviewed: boolean | null
          worth_it: boolean | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_category_override_fkey"
            columns: ["category_override"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "v_merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "v_review"
            referencedColumns: ["merchant_id"]
          },
          {
            foreignKeyName: "transactions_sms_id_fkey"
            columns: ["sms_id"]
            isOneToOne: false
            referencedRelation: "raw_sms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_subscription_link_id_fkey"
            columns: ["subscription_link_id"]
            isOneToOne: false
            referencedRelation: "subscription_links"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_cash_shortcut: { Args: { p: Json }; Returns: Json }
      delete_statement_batch: { Args: { batch: string }; Returns: number }
      ingest: { Args: { p: Json }; Returns: Json }
      is_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      link_logo_todo: {
        Args: { token: string }
        Returns: {
          app_domain: string
          link_id: number
        }[]
      }
      merchant_categories: {
        Args: { token: string }
        Returns: {
          category_id: string
          merchant_id: string
        }[]
      }
      merchant_logo_todo: {
        Args: { token: string }
        Returns: {
          app_domain: string
          merchant_id: string
        }[]
      }
      merge_merchants: {
        Args: { keep: string; merge: string[] }
        Returns: Json
      }
      pending_fx_dates: {
        Args: { token: string }
        Returns: {
          currency: string
          day: string
        }[]
      }
      reapply_rules: { Args: Record<PropertyKey, never>; Returns: number }
      relink_charges: {
        Args: { p_ids: string[]; p_link: number | null }
        Returns: number
      }
      rule_category: { Args: { merchant: string }; Returns: string }
      set_category_tag: {
        Args: {
          p_add: boolean
          p_category: string
          p_past: boolean
          p_tag: string
        }
        Returns: undefined
      }
      set_fx_rates: { Args: { p: Json }; Returns: Json }
      set_link_logos: { Args: { p: Json }; Returns: Json }
      set_merchant_logos: { Args: { p: Json }; Returns: Json }
      sub_link_rule: {
        Args: { p_kind: string; p_merchant: string }
        Returns: number
      }
      valid_features: { Args: { f: Json }; Returns: boolean }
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
  public: {
    Enums: {},
  },
} as const
