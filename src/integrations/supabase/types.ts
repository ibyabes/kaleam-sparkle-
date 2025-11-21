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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          account_code: string
          account_name: string
          account_name_ar: string
          account_type: Database["public"]["Enums"]["account_type"]
          created_at: string
          current_balance: number
          description: string | null
          description_ar: string | null
          id: string
          is_active: boolean
          is_system_account: boolean
          opening_balance: number
          organization_id: string
          parent_account_id: string | null
          updated_at: string
        }
        Insert: {
          account_code: string
          account_name: string
          account_name_ar: string
          account_type: Database["public"]["Enums"]["account_type"]
          created_at?: string
          current_balance?: number
          description?: string | null
          description_ar?: string | null
          id?: string
          is_active?: boolean
          is_system_account?: boolean
          opening_balance?: number
          organization_id: string
          parent_account_id?: string | null
          updated_at?: string
        }
        Update: {
          account_code?: string
          account_name?: string
          account_name_ar?: string
          account_type?: Database["public"]["Enums"]["account_type"]
          created_at?: string
          current_balance?: number
          description?: string | null
          description_ar?: string | null
          id?: string
          is_active?: boolean
          is_system_account?: boolean
          opening_balance?: number
          organization_id?: string
          parent_account_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      activities: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          organization_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          organization_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_loyalty_cards: {
        Row: {
          activated_date: string | null
          card_type_id: string
          created_at: string
          current_stamps: number | null
          customer_id: string
          expires_at: string | null
          free_services_available: number | null
          id: string
          organization_id: string
          purchase_date: string
          purchase_price: number | null
          services_remaining: number | null
          status: string
          updated_at: string
        }
        Insert: {
          activated_date?: string | null
          card_type_id: string
          created_at?: string
          current_stamps?: number | null
          customer_id: string
          expires_at?: string | null
          free_services_available?: number | null
          id?: string
          organization_id: string
          purchase_date?: string
          purchase_price?: number | null
          services_remaining?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          activated_date?: string | null
          card_type_id?: string
          created_at?: string
          current_stamps?: number | null
          customer_id?: string
          expires_at?: string | null
          free_services_available?: number | null
          id?: string
          organization_id?: string
          purchase_date?: string
          purchase_price?: number | null
          services_remaining?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_loyalty_cards_card_type_id_fkey"
            columns: ["card_type_id"]
            isOneToOne: false
            referencedRelation: "loyalty_card_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_loyalty_cards_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_loyalty_cards_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          country: string | null
          created_at: string | null
          email: string | null
          id: string
          is_deleted: boolean | null
          name: string | null
          organization_id: string
          phone: string
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          country?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_deleted?: boolean | null
          name?: string | null
          organization_id: string
          phone: string
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          country?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_deleted?: boolean | null
          name?: string | null
          organization_id?: string
          phone?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_approvals: {
        Row: {
          approval_level: number
          approved_at: string | null
          approver_user_id: string
          comments: string | null
          created_at: string
          expense_id: string
          id: string
          status: string
        }
        Insert: {
          approval_level: number
          approved_at?: string | null
          approver_user_id: string
          comments?: string | null
          created_at?: string
          expense_id: string
          id?: string
          status?: string
        }
        Update: {
          approval_level?: number
          approved_at?: string | null
          approver_user_id?: string
          comments?: string | null
          created_at?: string
          expense_id?: string
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_approvals_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_approvers: {
        Row: {
          approval_level: number
          approver_user_id: string
          created_at: string
          id: string
          is_active: boolean
          max_amount: number | null
          min_amount: number
          organization_id: string
          updated_at: string
        }
        Insert: {
          approval_level: number
          approver_user_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          max_amount?: number | null
          min_amount?: number
          organization_id: string
          updated_at?: string
        }
        Update: {
          approval_level?: number
          approver_user_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          max_amount?: number | null
          min_amount?: number
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_approvers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_categories: {
        Row: {
          account_id: string
          created_at: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          name_ar: string
          organization_id: string
          updated_at: string | null
        }
        Insert: {
          account_id: string
          created_at?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          name_ar: string
          organization_id: string
          updated_at?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          name_ar?: string
          organization_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expense_categories_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string | null
          description: string
          description_ar: string | null
          expense_category_id: string
          expense_date: string
          expense_number: string
          id: string
          notes: string | null
          organization_id: string
          paid_from_account_id: string
          payment_method: Database["public"]["Enums"]["payment_method_type"]
          receipt_url: string | null
          status: Database["public"]["Enums"]["expense_status"]
          updated_at: string
          vendor_name: string | null
          vendor_phone: string | null
        }
        Insert: {
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          description_ar?: string | null
          expense_category_id: string
          expense_date?: string
          expense_number: string
          id?: string
          notes?: string | null
          organization_id: string
          paid_from_account_id: string
          payment_method?: Database["public"]["Enums"]["payment_method_type"]
          receipt_url?: string | null
          status?: Database["public"]["Enums"]["expense_status"]
          updated_at?: string
          vendor_name?: string | null
          vendor_phone?: string | null
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          description_ar?: string | null
          expense_category_id?: string
          expense_date?: string
          expense_number?: string
          id?: string
          notes?: string | null
          organization_id?: string
          paid_from_account_id?: string
          payment_method?: Database["public"]["Enums"]["payment_method_type"]
          receipt_url?: string | null
          status?: Database["public"]["Enums"]["expense_status"]
          updated_at?: string
          vendor_name?: string | null
          vendor_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_expense_category_id_fkey"
            columns: ["expense_category_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_paid_from_account_id_fkey"
            columns: ["paid_from_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      features: {
        Row: {
          category: Database["public"]["Enums"]["feature_category"]
          created_at: string
          description: string | null
          description_ar: string | null
          feature_key: string
          feature_name: string
          feature_name_ar: string
          id: string
          is_active: boolean
          updated_at: string
        }
        Insert: {
          category?: Database["public"]["Enums"]["feature_category"]
          created_at?: string
          description?: string | null
          description_ar?: string | null
          feature_key: string
          feature_name: string
          feature_name_ar: string
          id?: string
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["feature_category"]
          created_at?: string
          description?: string | null
          description_ar?: string | null
          feature_key?: string
          feature_name?: string
          feature_name_ar?: string
          id?: string
          is_active?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          created_at: string | null
          customer_id: string
          id: string
          invoice_number: string
          loyalty_card_id: string | null
          loyalty_discount_amount: number | null
          organization_id: string
          status: string | null
          subtotal: number
          tax_amount: number | null
          total_amount: number
          updated_at: string | null
          work_order_id: string | null
        }
        Insert: {
          created_at?: string | null
          customer_id: string
          id?: string
          invoice_number: string
          loyalty_card_id?: string | null
          loyalty_discount_amount?: number | null
          organization_id: string
          status?: string | null
          subtotal: number
          tax_amount?: number | null
          total_amount: number
          updated_at?: string | null
          work_order_id?: string | null
        }
        Update: {
          created_at?: string | null
          customer_id?: string
          id?: string
          invoice_number?: string
          loyalty_card_id?: string | null
          loyalty_discount_amount?: number | null
          organization_id?: string
          status?: string | null
          subtotal?: number
          tax_amount?: number | null
          total_amount?: number
          updated_at?: string | null
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_loyalty_card_id_fkey"
            columns: ["loyalty_card_id"]
            isOneToOne: false
            referencedRelation: "customer_loyalty_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_card_transactions: {
        Row: {
          created_at: string
          created_by: string | null
          free_services_change: number | null
          id: string
          loyalty_card_id: string
          notes: string | null
          organization_id: string
          services_change: number | null
          stamps_change: number | null
          transaction_date: string
          transaction_type: Database["public"]["Enums"]["loyalty_transaction_type"]
          work_order_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          free_services_change?: number | null
          id?: string
          loyalty_card_id: string
          notes?: string | null
          organization_id: string
          services_change?: number | null
          stamps_change?: number | null
          transaction_date?: string
          transaction_type: Database["public"]["Enums"]["loyalty_transaction_type"]
          work_order_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          free_services_change?: number | null
          id?: string
          loyalty_card_id?: string
          notes?: string | null
          organization_id?: string
          services_change?: number | null
          stamps_change?: number | null
          transaction_date?: string
          transaction_type?: Database["public"]["Enums"]["loyalty_transaction_type"]
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_card_transactions_loyalty_card_id_fkey"
            columns: ["loyalty_card_id"]
            isOneToOne: false
            referencedRelation: "customer_loyalty_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_card_transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_card_transactions_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_card_types: {
        Row: {
          card_type: Database["public"]["Enums"]["loyalty_card_type"]
          created_at: string
          description: string | null
          description_ar: string | null
          free_visits_earned: number | null
          id: string
          is_active: boolean
          name: string
          name_ar: string
          organization_id: string
          package_price: number | null
          services_count: number | null
          updated_at: string
          valid_for_days: number | null
          visits_required: number | null
        }
        Insert: {
          card_type: Database["public"]["Enums"]["loyalty_card_type"]
          created_at?: string
          description?: string | null
          description_ar?: string | null
          free_visits_earned?: number | null
          id?: string
          is_active?: boolean
          name: string
          name_ar: string
          organization_id: string
          package_price?: number | null
          services_count?: number | null
          updated_at?: string
          valid_for_days?: number | null
          visits_required?: number | null
        }
        Update: {
          card_type?: Database["public"]["Enums"]["loyalty_card_type"]
          created_at?: string
          description?: string | null
          description_ar?: string | null
          free_visits_earned?: number | null
          id?: string
          is_active?: boolean
          name?: string
          name_ar?: string
          organization_id?: string
          package_price?: number | null
          services_count?: number | null
          updated_at?: string
          valid_for_days?: number | null
          visits_required?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_card_types_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          message_ar: string | null
          organization_id: string
          read_at: string | null
          reference_id: string | null
          reference_type: string | null
          title: string
          title_ar: string | null
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          message_ar?: string | null
          organization_id: string
          read_at?: string | null
          reference_id?: string | null
          reference_type?: string | null
          title: string
          title_ar?: string | null
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          message_ar?: string | null
          organization_id?: string
          read_at?: string | null
          reference_id?: string | null
          reference_type?: string | null
          title?: string
          title_ar?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_loyalty_settings: {
        Row: {
          allow_multiple_cards: boolean
          created_at: string
          id: string
          module_enabled: boolean
          organization_id: string
          updated_at: string
        }
        Insert: {
          allow_multiple_cards?: boolean
          created_at?: string
          id?: string
          module_enabled?: boolean
          organization_id: string
          updated_at?: string
        }
        Update: {
          allow_multiple_cards?: boolean
          created_at?: string
          id?: string
          module_enabled?: boolean
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_loyalty_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: string | null
          city: string | null
          company_name: string
          country: string | null
          created_at: string | null
          default_bank_account_id: string | null
          default_card_account_id: string | null
          default_cash_account_id: string | null
          email: string | null
          google_maps_link: string | null
          id: string
          invoice_sequence_start: number | null
          invoice_title: string | null
          is_deleted: boolean | null
          logo_url: string | null
          mobile: string | null
          phone: string | null
          tax_number: string | null
          tax_percentage: number | null
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          company_name: string
          country?: string | null
          created_at?: string | null
          default_bank_account_id?: string | null
          default_card_account_id?: string | null
          default_cash_account_id?: string | null
          email?: string | null
          google_maps_link?: string | null
          id?: string
          invoice_sequence_start?: number | null
          invoice_title?: string | null
          is_deleted?: boolean | null
          logo_url?: string | null
          mobile?: string | null
          phone?: string | null
          tax_number?: string | null
          tax_percentage?: number | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          company_name?: string
          country?: string | null
          created_at?: string | null
          default_bank_account_id?: string | null
          default_card_account_id?: string | null
          default_cash_account_id?: string | null
          email?: string | null
          google_maps_link?: string | null
          id?: string
          invoice_sequence_start?: number | null
          invoice_title?: string | null
          is_deleted?: boolean | null
          logo_url?: string | null
          mobile?: string | null
          phone?: string | null
          tax_number?: string | null
          tax_percentage?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_default_bank_account_id_fkey"
            columns: ["default_bank_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizations_default_card_account_id_fkey"
            columns: ["default_card_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizations_default_cash_account_id_fkey"
            columns: ["default_cash_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      package_services: {
        Row: {
          created_at: string | null
          id: string
          package_id: string
          service_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          package_id: string
          service_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          package_id?: string
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_services_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "service_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string | null
          id: string
          invoice_id: string
          notes: string | null
          organization_id: string
          payment_account_id: string | null
          payment_date: string | null
          payment_method: string | null
          payment_reference: string | null
          transaction_id: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          id?: string
          invoice_id: string
          notes?: string | null
          organization_id: string
          payment_account_id?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          transaction_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          id?: string
          invoice_id?: string
          notes?: string | null
          organization_id?: string
          payment_account_id?: string | null
          payment_date?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoice_payment_status"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_payment_account_id_fkey"
            columns: ["payment_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          avatar_url: string | null
          commission_enabled: boolean | null
          commission_percentage: number | null
          created_at: string | null
          full_name: string | null
          id: string
          organization_id: string | null
          phone: string | null
          pin: string | null
          salary_type: Database["public"]["Enums"]["salary_type"] | null
          salary_value: number | null
          updated_at: string | null
          username: string | null
        }
        Insert: {
          address?: string | null
          avatar_url?: string | null
          commission_enabled?: boolean | null
          commission_percentage?: number | null
          created_at?: string | null
          full_name?: string | null
          id: string
          organization_id?: string | null
          phone?: string | null
          pin?: string | null
          salary_type?: Database["public"]["Enums"]["salary_type"] | null
          salary_value?: number | null
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          commission_enabled?: boolean | null
          commission_percentage?: number | null
          created_at?: string | null
          full_name?: string | null
          id?: string
          organization_id?: string | null
          phone?: string | null
          pin?: string | null
          salary_type?: Database["public"]["Enums"]["salary_type"] | null
          salary_value?: number | null
          updated_at?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      service_groups: {
        Row: {
          created_at: string | null
          icon: string | null
          id: string
          name: string
          name_ar: string | null
          organization_id: string
        }
        Insert: {
          created_at?: string | null
          icon?: string | null
          id?: string
          name: string
          name_ar?: string | null
          organization_id: string
        }
        Update: {
          created_at?: string | null
          icon?: string | null
          id?: string
          name?: string
          name_ar?: string | null
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_groups_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      service_packages: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          organization_id: string
          price: number
          updated_at: string | null
          valid_from: string
          valid_to: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          organization_id: string
          price: number
          updated_at?: string | null
          valid_from: string
          valid_to: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          organization_id?: string
          price?: number
          updated_at?: string | null
          valid_from?: string
          valid_to?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_packages_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          commission_enabled: boolean | null
          created_at: string | null
          description: string | null
          description_ar: string | null
          estimated_time: number | null
          group_id: string | null
          id: string
          is_active: boolean | null
          motorcycle_price: number | null
          name: string
          name_ar: string | null
          organization_id: string
          sedan_price: number | null
          suv_price: number | null
          tax_percentage: number | null
          truck_price: number | null
          updated_at: string | null
        }
        Insert: {
          commission_enabled?: boolean | null
          created_at?: string | null
          description?: string | null
          description_ar?: string | null
          estimated_time?: number | null
          group_id?: string | null
          id?: string
          is_active?: boolean | null
          motorcycle_price?: number | null
          name: string
          name_ar?: string | null
          organization_id: string
          sedan_price?: number | null
          suv_price?: number | null
          tax_percentage?: number | null
          truck_price?: number | null
          updated_at?: string | null
        }
        Update: {
          commission_enabled?: boolean | null
          created_at?: string | null
          description?: string | null
          description_ar?: string | null
          estimated_time?: number | null
          group_id?: string | null
          id?: string
          is_active?: boolean | null
          motorcycle_price?: number | null
          name?: string
          name_ar?: string | null
          organization_id?: string
          sedan_price?: number | null
          suv_price?: number | null
          tax_percentage?: number | null
          truck_price?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "services_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "service_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_features: {
        Row: {
          created_at: string
          feature_id: string
          id: string
          is_enabled: boolean
          limit_value: number | null
          subscription_tier: string
        }
        Insert: {
          created_at?: string
          feature_id: string
          id?: string
          is_enabled?: boolean
          limit_value?: number | null
          subscription_tier: string
        }
        Update: {
          created_at?: string
          feature_id?: string
          id?: string
          is_enabled?: boolean
          limit_value?: number | null
          subscription_tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_features_feature_id_fkey"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "features"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string | null
          end_date: string | null
          features_config: Json | null
          id: string
          is_active: boolean | null
          max_invoices_per_month: number | null
          max_users: number | null
          max_work_orders_per_month: number | null
          organization_id: string
          start_date: string | null
          tier: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          end_date?: string | null
          features_config?: Json | null
          id?: string
          is_active?: boolean | null
          max_invoices_per_month?: number | null
          max_users?: number | null
          max_work_orders_per_month?: number | null
          organization_id: string
          start_date?: string | null
          tier?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          end_date?: string | null
          features_config?: Json | null
          id?: string
          is_active?: boolean | null
          max_invoices_per_month?: number | null
          max_users?: number | null
          max_work_orders_per_month?: number | null
          organization_id?: string
          start_date?: string | null
          tier?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string | null
          credit_amount: number
          debit_amount: number
          description: string
          description_ar: string | null
          id: string
          notes: string | null
          organization_id: string
          reference_id: string | null
          reference_type: string | null
          status: Database["public"]["Enums"]["transaction_status"]
          transaction_date: string
          transaction_number: string
          transaction_type: Database["public"]["Enums"]["transaction_type"]
          updated_at: string
        }
        Insert: {
          account_id: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          credit_amount?: number
          debit_amount?: number
          description: string
          description_ar?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          reference_id?: string | null
          reference_type?: string | null
          status?: Database["public"]["Enums"]["transaction_status"]
          transaction_date?: string
          transaction_number: string
          transaction_type: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string
        }
        Update: {
          account_id?: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          credit_amount?: number
          debit_amount?: number
          description?: string
          description_ar?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          reference_id?: string | null
          reference_type?: string | null
          status?: Database["public"]["Enums"]["transaction_status"]
          transaction_date?: string
          transaction_number?: string
          transaction_type?: Database["public"]["Enums"]["transaction_type"]
          updated_at?: string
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
            foreignKeyName: "transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_permissions: {
        Row: {
          can_approve: boolean | null
          can_create: boolean
          can_delete: boolean
          can_edit: boolean
          can_view: boolean
          created_at: string
          feature_id: string
          id: string
          organization_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          can_approve?: boolean | null
          can_create?: boolean
          can_delete?: boolean
          can_edit?: boolean
          can_view?: boolean
          created_at?: string
          feature_id: string
          id?: string
          organization_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          can_approve?: boolean | null
          can_create?: boolean
          can_delete?: boolean
          can_edit?: boolean
          can_view?: boolean
          created_at?: string
          feature_id?: string
          id?: string
          organization_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_permissions_feature_id_fkey"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "features"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_permissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          created_at: string | null
          customer_id: string
          id: string
          organization_id: string
          photo_url: string | null
          plate_number: string | null
          updated_at: string | null
          vehicle_type: string | null
        }
        Insert: {
          created_at?: string | null
          customer_id: string
          id?: string
          organization_id: string
          photo_url?: string | null
          plate_number?: string | null
          updated_at?: string | null
          vehicle_type?: string | null
        }
        Update: {
          created_at?: string | null
          customer_id?: string
          id?: string
          organization_id?: string
          photo_url?: string | null
          plate_number?: string | null
          updated_at?: string | null
          vehicle_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      work_order_history: {
        Row: {
          changed_by: string | null
          created_at: string
          field_changed: string
          id: string
          new_value: string | null
          old_value: string | null
          organization_id: string
          work_order_id: string
        }
        Insert: {
          changed_by?: string | null
          created_at?: string
          field_changed: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          organization_id: string
          work_order_id: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          field_changed?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          organization_id?: string
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_order_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_history_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      work_order_services: {
        Row: {
          created_at: string | null
          id: string
          organization_id: string
          price: number
          service_id: string
          work_order_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          organization_id: string
          price: number
          service_id: string
          work_order_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          organization_id?: string
          price?: number
          service_id?: string
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_order_services_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_order_services_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      work_orders: {
        Row: {
          actual_completion: string | null
          created_at: string | null
          customer_id: string
          estimated_completion: string | null
          id: string
          is_loyalty_service: boolean | null
          loyalty_card_id: string | null
          loyalty_discount_amount: number | null
          notes: string | null
          organization_id: string
          queue_date: string | null
          queue_number: number | null
          service_id: string
          started_at: string | null
          status: string | null
          technician_id: string | null
          updated_at: string | null
          vehicle_id: string | null
          work_order_number: string | null
        }
        Insert: {
          actual_completion?: string | null
          created_at?: string | null
          customer_id: string
          estimated_completion?: string | null
          id?: string
          is_loyalty_service?: boolean | null
          loyalty_card_id?: string | null
          loyalty_discount_amount?: number | null
          notes?: string | null
          organization_id: string
          queue_date?: string | null
          queue_number?: number | null
          service_id: string
          started_at?: string | null
          status?: string | null
          technician_id?: string | null
          updated_at?: string | null
          vehicle_id?: string | null
          work_order_number?: string | null
        }
        Update: {
          actual_completion?: string | null
          created_at?: string | null
          customer_id?: string
          estimated_completion?: string | null
          id?: string
          is_loyalty_service?: boolean | null
          loyalty_card_id?: string | null
          loyalty_discount_amount?: number | null
          notes?: string | null
          organization_id?: string
          queue_date?: string | null
          queue_number?: number | null
          service_id?: string
          started_at?: string | null
          status?: string | null
          technician_id?: string | null
          updated_at?: string | null
          vehicle_id?: string | null
          work_order_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "work_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_loyalty_card_id_fkey"
            columns: ["loyalty_card_id"]
            isOneToOne: false
            referencedRelation: "customer_loyalty_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_orders_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      invoice_payment_status: {
        Row: {
          id: string | null
          invoice_number: string | null
          paid_amount: number | null
          payment_status: string | null
          remaining_amount: number | null
          total_amount: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      calculate_balance_impact: {
        Args: {
          _account_type: Database["public"]["Enums"]["account_type"]
          _credit_amount: number
          _debit_amount: number
        }
        Returns: number
      }
      generate_daily_queue_number: { Args: { org_id: string }; Returns: number }
      generate_expense_number: { Args: { org_id: string }; Returns: string }
      generate_transaction_number: { Args: { org_id: string }; Returns: string }
      generate_work_order_number: { Args: { org_id: string }; Returns: string }
      get_user_organization_id: { Args: never; Returns: string }
      has_feature: {
        Args: { _feature_key: string; _organization_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      initialize_default_accounts: {
        Args: { org_id: string }
        Returns: undefined
      }
      initialize_expense_categories: {
        Args: { org_id: string }
        Returns: undefined
      }
      recalculate_all_account_balances: {
        Args: { org_id: string }
        Returns: undefined
      }
      use_loyalty_card_service: {
        Args: {
          _card_id: string
          _use_free_service?: boolean
          _work_order_id: string
        }
        Returns: Json
      }
      user_can_access_feature: {
        Args: { _action: string; _feature_key: string; _user_id: string }
        Returns: boolean
      }
      validate_loyalty_card_usage: {
        Args: { _card_id: string; _organization_id: string }
        Returns: Json
      }
    }
    Enums: {
      account_type: "asset" | "liability" | "equity" | "revenue" | "expense"
      app_role:
        | "admin"
        | "receptionist"
        | "technician"
        | "accountant"
        | "manager"
        | "supervisor"
      expense_status:
        | "draft"
        | "pending_approval"
        | "approved"
        | "rejected"
        | "paid"
      feature_category:
        | "financial"
        | "operations"
        | "reports"
        | "management"
        | "settings"
      loyalty_card_type: "prepaid_package" | "stamp_reward"
      loyalty_transaction_type:
        | "purchase"
        | "service_use"
        | "stamp_add"
        | "reward_claim"
        | "expiry"
        | "refund"
      payment_method_type: "cash" | "bank_transfer" | "cheque" | "credit_card"
      salary_type: "monthly" | "daily" | "hourly"
      transaction_status: "draft" | "pending" | "approved" | "rejected"
      transaction_type:
        | "invoice_payment"
        | "expense"
        | "adjustment"
        | "opening_balance"
        | "transfer"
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
    Enums: {
      account_type: ["asset", "liability", "equity", "revenue", "expense"],
      app_role: [
        "admin",
        "receptionist",
        "technician",
        "accountant",
        "manager",
        "supervisor",
      ],
      expense_status: [
        "draft",
        "pending_approval",
        "approved",
        "rejected",
        "paid",
      ],
      feature_category: [
        "financial",
        "operations",
        "reports",
        "management",
        "settings",
      ],
      loyalty_card_type: ["prepaid_package", "stamp_reward"],
      loyalty_transaction_type: [
        "purchase",
        "service_use",
        "stamp_add",
        "reward_claim",
        "expiry",
        "refund",
      ],
      payment_method_type: ["cash", "bank_transfer", "cheque", "credit_card"],
      salary_type: ["monthly", "daily", "hourly"],
      transaction_status: ["draft", "pending", "approved", "rejected"],
      transaction_type: [
        "invoice_payment",
        "expense",
        "adjustment",
        "opening_balance",
        "transfer",
      ],
    },
  },
} as const
