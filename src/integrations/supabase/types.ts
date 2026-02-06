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
      am_calendar_blocks: {
        Row: {
          am_user_id: string
          blocked_date: string
          created_at: string
          end_time: string | null
          id: string
          reason: string | null
          start_time: string | null
        }
        Insert: {
          am_user_id: string
          blocked_date: string
          created_at?: string
          end_time?: string | null
          id?: string
          reason?: string | null
          start_time?: string | null
        }
        Update: {
          am_user_id?: string
          blocked_date?: string
          created_at?: string
          end_time?: string | null
          id?: string
          reason?: string | null
          start_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "am_calendar_blocks_am_user_id_fkey"
            columns: ["am_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clinics: {
        Row: {
          area: string | null
          cm_id: string | null
          created_at: string
          id: string
          migration_date: string | null
          name: string
        }
        Insert: {
          area?: string | null
          cm_id?: string | null
          created_at?: string
          id?: string
          migration_date?: string | null
          name: string
        }
        Update: {
          area?: string | null
          cm_id?: string | null
          created_at?: string
          id?: string
          migration_date?: string | null
          name?: string
        }
        Relationships: []
      }
      course_clicks: {
        Row: {
          clicked_at: string
          course_id: string
          device_id: string | null
          id: string
          user_id: string | null
        }
        Insert: {
          clicked_at?: string
          course_id: string
          device_id?: string | null
          id?: string
          user_id?: string | null
        }
        Update: {
          clicked_at?: string
          course_id?: string
          device_id?: string | null
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_clicks_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_pdf_chunks: {
        Row: {
          course_id: string
          created_at: string
          id: string
          page_number: number
          pdf_path: string
          text_content: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          page_number: number
          pdf_path: string
          text_content: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          page_number?: number
          pdf_path?: string
          text_content?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_pdf_chunks_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          id: string
          is_published: boolean | null
          sort_order: number | null
          thumbnail_url: string | null
          title: string
          updated_at: string | null
          url: string
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_published?: boolean | null
          sort_order?: number | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string | null
          url: string
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_published?: boolean | null
          sort_order?: number | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string | null
          url?: string
        }
        Relationships: []
      }
      egoless_clinic_kpi: {
        Row: {
          accept_pv_percentage: number | null
          clinic_id: string
          created_at: string | null
          created_by: string | null
          id: string
          is_baseline: boolean | null
          month_number: number
          ticket_medio_accettato: number | null
          updated_at: string | null
          year: number
        }
        Insert: {
          accept_pv_percentage?: number | null
          clinic_id: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_baseline?: boolean | null
          month_number: number
          ticket_medio_accettato?: number | null
          updated_at?: string | null
          year?: number
        }
        Update: {
          accept_pv_percentage?: number | null
          clinic_id?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_baseline?: boolean | null
          month_number?: number
          ticket_medio_accettato?: number | null
          updated_at?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "egoless_clinic_kpi_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_clinic_kpi_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_course_completions: {
        Row: {
          clinic_id: string
          completed_at: string | null
          completed_by: string | null
          id: string
          theme_id: string
          verified_by: string | null
        }
        Insert: {
          clinic_id: string
          completed_at?: string | null
          completed_by?: string | null
          id?: string
          theme_id: string
          verified_by?: string | null
        }
        Update: {
          clinic_id?: string
          completed_at?: string | null
          completed_by?: string | null
          id?: string
          theme_id?: string
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "egoless_course_completions_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_course_completions_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_course_completions_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "egoless_monthly_themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_course_completions_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_group_clinics: {
        Row: {
          clinic_id: string
          created_at: string | null
          group_id: string
          id: string
        }
        Insert: {
          clinic_id: string
          created_at?: string | null
          group_id: string
          id?: string
        }
        Update: {
          clinic_id?: string
          created_at?: string | null
          group_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "egoless_group_clinics_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: true
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_group_clinics_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "egoless_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_group_messages: {
        Row: {
          content: string
          created_at: string | null
          group_id: string
          id: string
          is_pinned: boolean | null
          sender_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          group_id: string
          id?: string
          is_pinned?: boolean | null
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          group_id?: string
          id?: string
          is_pinned?: boolean | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "egoless_group_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "egoless_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_group_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_groups: {
        Row: {
          created_at: string | null
          id: string
          name: string
          pinned_message_id: string | null
          tutor_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          pinned_message_id?: string | null
          tutor_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          pinned_message_id?: string | null
          tutor_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "egoless_groups_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_monthly_themes: {
        Row: {
          ai_prompt: string | null
          course_id: string | null
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          materials_url: string | null
          month_number: number
          pdf_path: string | null
          quiz_auto_generation: boolean | null
          quiz_day_of_week: number | null
          quiz_duration_days: number | null
          quiz_time_limit_minutes: number | null
          title: string
          updated_at: string | null
          year: number
        }
        Insert: {
          ai_prompt?: string | null
          course_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          materials_url?: string | null
          month_number: number
          pdf_path?: string | null
          quiz_auto_generation?: boolean | null
          quiz_day_of_week?: number | null
          quiz_duration_days?: number | null
          quiz_time_limit_minutes?: number | null
          title: string
          updated_at?: string | null
          year?: number
        }
        Update: {
          ai_prompt?: string | null
          course_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          materials_url?: string | null
          month_number?: number
          pdf_path?: string | null
          quiz_auto_generation?: boolean | null
          quiz_day_of_week?: number | null
          quiz_duration_days?: number | null
          quiz_time_limit_minutes?: number | null
          title?: string
          updated_at?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "egoless_monthly_themes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_okr_monthly_reports: {
        Row: {
          created_at: string | null
          email_sent_at: string | null
          generated_at: string | null
          group_details: Json | null
          id: string
          kr1_company_ticket_delta: number | null
          kr1_company_ticket_value: number | null
          kr1_previous_month_ticket: number | null
          kr2_participation_rate_company: number | null
          kr2_quality_rate_company: number | null
          kr2_report_rate_company: number | null
          kr2_sessions_completed: number | null
          kr2_sessions_total: number | null
          kr3_company_distribution: Json | null
          kr4_avg_group_score: number | null
          month_number: number
          report_status: string | null
          updated_at: string | null
          year: number
        }
        Insert: {
          created_at?: string | null
          email_sent_at?: string | null
          generated_at?: string | null
          group_details?: Json | null
          id?: string
          kr1_company_ticket_delta?: number | null
          kr1_company_ticket_value?: number | null
          kr1_previous_month_ticket?: number | null
          kr2_participation_rate_company?: number | null
          kr2_quality_rate_company?: number | null
          kr2_report_rate_company?: number | null
          kr2_sessions_completed?: number | null
          kr2_sessions_total?: number | null
          kr3_company_distribution?: Json | null
          kr4_avg_group_score?: number | null
          month_number: number
          report_status?: string | null
          updated_at?: string | null
          year: number
        }
        Update: {
          created_at?: string | null
          email_sent_at?: string | null
          generated_at?: string | null
          group_details?: Json | null
          id?: string
          kr1_company_ticket_delta?: number | null
          kr1_company_ticket_value?: number | null
          kr1_previous_month_ticket?: number | null
          kr2_participation_rate_company?: number | null
          kr2_quality_rate_company?: number | null
          kr2_report_rate_company?: number | null
          kr2_sessions_completed?: number | null
          kr2_sessions_total?: number | null
          kr3_company_distribution?: Json | null
          kr4_avg_group_score?: number | null
          month_number?: number
          report_status?: string | null
          updated_at?: string | null
          year?: number
        }
        Relationships: []
      }
      egoless_program: {
        Row: {
          ai_context_prompt: string | null
          created_at: string | null
          end_date: string
          id: string
          is_active: boolean | null
          name: string
          start_date: string
          updated_at: string | null
        }
        Insert: {
          ai_context_prompt?: string | null
          created_at?: string | null
          end_date: string
          id?: string
          is_active?: boolean | null
          name?: string
          start_date: string
          updated_at?: string | null
        }
        Update: {
          ai_context_prompt?: string | null
          created_at?: string | null
          end_date?: string
          id?: string
          is_active?: boolean | null
          name?: string
          start_date?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      egoless_quiz_answers: {
        Row: {
          answer_order: number
          answer_text: string
          created_at: string | null
          id: string
          is_correct: boolean | null
          question_id: string
        }
        Insert: {
          answer_order?: number
          answer_text: string
          created_at?: string | null
          id?: string
          is_correct?: boolean | null
          question_id: string
        }
        Update: {
          answer_order?: number
          answer_text?: string
          created_at?: string | null
          id?: string
          is_correct?: boolean | null
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "egoless_quiz_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "egoless_quiz_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_quiz_attempts: {
        Row: {
          completed_at: string | null
          id: string
          max_score: number | null
          quiz_id: string
          score: number | null
          started_at: string | null
          time_taken_seconds: number | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          id?: string
          max_score?: number | null
          quiz_id: string
          score?: number | null
          started_at?: string | null
          time_taken_seconds?: number | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          id?: string
          max_score?: number | null
          quiz_id?: string
          score?: number | null
          started_at?: string | null
          time_taken_seconds?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "egoless_quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "egoless_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_quiz_monthly_prizes: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          month_number: number
          prize_1st: string | null
          prize_2nd: string | null
          prize_3rd: string | null
          updated_at: string | null
          year: number
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          month_number: number
          prize_1st?: string | null
          prize_2nd?: string | null
          prize_3rd?: string | null
          updated_at?: string | null
          year?: number
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          month_number?: number
          prize_1st?: string | null
          prize_2nd?: string | null
          prize_3rd?: string | null
          updated_at?: string | null
          year?: number
        }
        Relationships: []
      }
      egoless_quiz_questions: {
        Row: {
          created_at: string | null
          id: string
          points: number | null
          question_order: number
          question_text: string
          quiz_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          points?: number | null
          question_order?: number
          question_text: string
          quiz_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          points?: number | null
          question_order?: number
          question_text?: string
          quiz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "egoless_quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "egoless_quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_quiz_responses: {
        Row: {
          answered_at: string | null
          attempt_id: string
          id: string
          is_correct: boolean | null
          question_id: string
          selected_answer_id: string | null
        }
        Insert: {
          answered_at?: string | null
          attempt_id: string
          id?: string
          is_correct?: boolean | null
          question_id: string
          selected_answer_id?: string | null
        }
        Update: {
          answered_at?: string | null
          attempt_id?: string
          id?: string
          is_correct?: boolean | null
          question_id?: string
          selected_answer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "egoless_quiz_responses_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "egoless_quiz_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_quiz_responses_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "egoless_quiz_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_quiz_responses_selected_answer_id_fkey"
            columns: ["selected_answer_id"]
            isOneToOne: false
            referencedRelation: "egoless_quiz_answers"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_quiz_schedule: {
        Row: {
          created_at: string | null
          id: string
          month_number: number
          notification_reminder_sent: boolean | null
          notification_results_sent: boolean | null
          notification_start_sent: boolean | null
          quiz_id: string | null
          scheduled_end: string
          scheduled_start: string
          status: string
          theme_id: string
          updated_at: string | null
          week_number: number
          year: number
        }
        Insert: {
          created_at?: string | null
          id?: string
          month_number: number
          notification_reminder_sent?: boolean | null
          notification_results_sent?: boolean | null
          notification_start_sent?: boolean | null
          quiz_id?: string | null
          scheduled_end: string
          scheduled_start: string
          status?: string
          theme_id: string
          updated_at?: string | null
          week_number: number
          year?: number
        }
        Update: {
          created_at?: string | null
          id?: string
          month_number?: number
          notification_reminder_sent?: boolean | null
          notification_results_sent?: boolean | null
          notification_start_sent?: boolean | null
          quiz_id?: string | null
          scheduled_end?: string
          scheduled_start?: string
          status?: string
          theme_id?: string
          updated_at?: string | null
          week_number?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "egoless_quiz_schedule_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "egoless_quizzes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_quiz_schedule_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "egoless_monthly_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_quizzes: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          ends_at: string
          id: string
          is_ai_generated: boolean | null
          month_number: number
          notification_sent: boolean | null
          results_published: boolean | null
          starts_at: string
          status: string
          theme_id: string | null
          time_limit_minutes: number | null
          title: string
          updated_at: string | null
          week_number: number
          year: number
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          ends_at: string
          id?: string
          is_ai_generated?: boolean | null
          month_number: number
          notification_sent?: boolean | null
          results_published?: boolean | null
          starts_at: string
          status?: string
          theme_id?: string | null
          time_limit_minutes?: number | null
          title: string
          updated_at?: string | null
          week_number: number
          year?: number
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          ends_at?: string
          id?: string
          is_ai_generated?: boolean | null
          month_number?: number
          notification_sent?: boolean | null
          results_published?: boolean | null
          starts_at?: string
          status?: string
          theme_id?: string | null
          time_limit_minutes?: number | null
          title?: string
          updated_at?: string | null
          week_number?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "egoless_quizzes_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "egoless_monthly_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_roleplay_attendance: {
        Row: {
          created_at: string | null
          id: string
          recorded_by: string | null
          session_id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          recorded_by?: string | null
          session_id: string
          status: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          recorded_by?: string | null
          session_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "egoless_roleplay_attendance_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_roleplay_attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "egoless_roleplay_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_roleplay_attendance_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_roleplay_sessions: {
        Row: {
          ai_suggestions: Json | null
          ai_summary: string | null
          created_at: string | null
          group_id: string
          id: string
          initial_notification_sent: boolean | null
          link_request_sent: boolean | null
          link_requested_at: string | null
          location_type: string | null
          month_number: number
          physical_address: string | null
          reminder_1d_sent: boolean | null
          reminder_7d_sent: boolean | null
          scheduled_date: string | null
          session_time: string | null
          status: string | null
          survey_deadline: string | null
          survey_sent_at: string | null
          teams_link: string | null
          tutor_id: string | null
          updated_at: string | null
          year: number
        }
        Insert: {
          ai_suggestions?: Json | null
          ai_summary?: string | null
          created_at?: string | null
          group_id: string
          id?: string
          initial_notification_sent?: boolean | null
          link_request_sent?: boolean | null
          link_requested_at?: string | null
          location_type?: string | null
          month_number: number
          physical_address?: string | null
          reminder_1d_sent?: boolean | null
          reminder_7d_sent?: boolean | null
          scheduled_date?: string | null
          session_time?: string | null
          status?: string | null
          survey_deadline?: string | null
          survey_sent_at?: string | null
          teams_link?: string | null
          tutor_id?: string | null
          updated_at?: string | null
          year?: number
        }
        Update: {
          ai_suggestions?: Json | null
          ai_summary?: string | null
          created_at?: string | null
          group_id?: string
          id?: string
          initial_notification_sent?: boolean | null
          link_request_sent?: boolean | null
          link_requested_at?: string | null
          location_type?: string | null
          month_number?: number
          physical_address?: string | null
          reminder_1d_sent?: boolean | null
          reminder_7d_sent?: boolean | null
          scheduled_date?: string | null
          session_time?: string | null
          status?: string | null
          survey_deadline?: string | null
          survey_sent_at?: string | null
          teams_link?: string | null
          tutor_id?: string | null
          updated_at?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "egoless_roleplay_sessions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "egoless_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_roleplay_sessions_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_simulator_contests: {
        Row: {
          active_phase_id: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          enabled_phase_numbers: number[] | null
          end_date: string
          id: string
          max_attempts_per_user: number | null
          prize_1st: string | null
          prize_2nd: string | null
          prize_3rd: string | null
          reward_amount: number | null
          start_date: string
          status: string
          title: string
          updated_at: string | null
        }
        Insert: {
          active_phase_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          enabled_phase_numbers?: number[] | null
          end_date: string
          id?: string
          max_attempts_per_user?: number | null
          prize_1st?: string | null
          prize_2nd?: string | null
          prize_3rd?: string | null
          reward_amount?: number | null
          start_date: string
          status?: string
          title: string
          updated_at?: string | null
        }
        Update: {
          active_phase_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          enabled_phase_numbers?: number[] | null
          end_date?: string
          id?: string
          max_attempts_per_user?: number | null
          prize_1st?: string | null
          prize_2nd?: string | null
          prize_3rd?: string | null
          reward_amount?: number | null
          start_date?: string
          status?: string
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "egoless_simulator_contests_active_phase_id_fkey"
            columns: ["active_phase_id"]
            isOneToOne: false
            referencedRelation: "egoless_simulator_phases"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_simulator_phases: {
        Row: {
          ai_prompt: string | null
          created_at: string | null
          id: string
          name: string
          objective: string
          phase_number: number
          updated_at: string | null
        }
        Insert: {
          ai_prompt?: string | null
          created_at?: string | null
          id?: string
          name?: string
          objective?: string
          phase_number: number
          updated_at?: string | null
        }
        Update: {
          ai_prompt?: string | null
          created_at?: string | null
          id?: string
          name?: string
          objective?: string
          phase_number?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      egoless_simulator_session_turns: {
        Row: {
          ai_response: string
          created_at: string | null
          id: string
          phase_number: number
          session_id: string
          turn_number: number | null
          user_message: string
        }
        Insert: {
          ai_response: string
          created_at?: string | null
          id?: string
          phase_number: number
          session_id: string
          turn_number?: number | null
          user_message: string
        }
        Update: {
          ai_response?: string
          created_at?: string | null
          id?: string
          phase_number?: number
          session_id?: string
          turn_number?: number | null
          user_message?: string
        }
        Relationships: [
          {
            foreignKeyName: "egoless_simulator_session_turns_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "egoless_simulator_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_simulator_sessions: {
        Row: {
          completed_at: string | null
          contest_id: string | null
          created_at: string | null
          current_phase: number | null
          feedback: string | null
          id: string
          mode: string | null
          outcome: string | null
          phase_number: number | null
          started_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          contest_id?: string | null
          created_at?: string | null
          current_phase?: number | null
          feedback?: string | null
          id?: string
          mode?: string | null
          outcome?: string | null
          phase_number?: number | null
          started_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          contest_id?: string | null
          created_at?: string | null
          current_phase?: number | null
          feedback?: string | null
          id?: string
          mode?: string | null
          outcome?: string | null
          phase_number?: number | null
          started_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "egoless_simulator_sessions_contest_id_fkey"
            columns: ["contest_id"]
            isOneToOne: false
            referencedRelation: "egoless_simulator_contests"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_simulator_wallets: {
        Row: {
          attempts_used: number | null
          contest_id: string
          created_at: string | null
          id: string
          ko_count: number | null
          ok_count: number | null
          total_amount: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          attempts_used?: number | null
          contest_id: string
          created_at?: string | null
          id?: string
          ko_count?: number | null
          ok_count?: number | null
          total_amount?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          attempts_used?: number | null
          contest_id?: string
          created_at?: string | null
          id?: string
          ko_count?: number | null
          ok_count?: number | null
          total_amount?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "egoless_simulator_wallets_contest_id_fkey"
            columns: ["contest_id"]
            isOneToOne: false
            referencedRelation: "egoless_simulator_contests"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_tutor_reports: {
        Row: {
          attendance_notes: string | null
          common_errors: string | null
          general_notes: string | null
          id: string
          improvement_vs_previous: number | null
          issues_found: string | null
          method_adherence: number | null
          participant_engagement: number | null
          quality: string | null
          session_id: string
          submitted_at: string | null
          theme_coverage: number | null
          tutor_id: string
        }
        Insert: {
          attendance_notes?: string | null
          common_errors?: string | null
          general_notes?: string | null
          id?: string
          improvement_vs_previous?: number | null
          issues_found?: string | null
          method_adherence?: number | null
          participant_engagement?: number | null
          quality?: string | null
          session_id: string
          submitted_at?: string | null
          theme_coverage?: number | null
          tutor_id: string
        }
        Update: {
          attendance_notes?: string | null
          common_errors?: string | null
          general_notes?: string | null
          id?: string
          improvement_vs_previous?: number | null
          issues_found?: string | null
          method_adherence?: number | null
          participant_engagement?: number | null
          quality?: string | null
          session_id?: string
          submitted_at?: string | null
          theme_coverage?: number | null
          tutor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "egoless_tutor_reports_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "egoless_roleplay_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "egoless_tutor_reports_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      egoless_user_quiz_stats: {
        Row: {
          current_status: string | null
          id: string
          is_monthly_winner: boolean | null
          month_number: number
          prize_awarded: boolean | null
          quizzes_completed: number | null
          simulator_points: number | null
          total_points: number | null
          updated_at: string | null
          user_id: string
          year: number
        }
        Insert: {
          current_status?: string | null
          id?: string
          is_monthly_winner?: boolean | null
          month_number: number
          prize_awarded?: boolean | null
          quizzes_completed?: number | null
          simulator_points?: number | null
          total_points?: number | null
          updated_at?: string | null
          user_id: string
          year?: number
        }
        Update: {
          current_status?: string | null
          id?: string
          is_monthly_winner?: boolean | null
          month_number?: number
          prize_awarded?: boolean | null
          quizzes_completed?: number | null
          simulator_points?: number | null
          total_points?: number | null
          updated_at?: string | null
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      email_schedules: {
        Row: {
          clinic_id: string | null
          created_at: string
          email_address: string | null
          email_type: string
          error_message: string | null
          event_id: string | null
          id: string
          metadata: Json | null
          recipient_name: string | null
          scheduled_at: string
          sent: boolean | null
          sent_at: string | null
          user_id: string
        }
        Insert: {
          clinic_id?: string | null
          created_at?: string
          email_address?: string | null
          email_type: string
          error_message?: string | null
          event_id?: string | null
          id?: string
          metadata?: Json | null
          recipient_name?: string | null
          scheduled_at: string
          sent?: boolean | null
          sent_at?: string | null
          user_id: string
        }
        Update: {
          clinic_id?: string | null
          created_at?: string
          email_address?: string | null
          email_type?: string
          error_message?: string | null
          event_id?: string | null
          id?: string
          metadata?: Json | null
          recipient_name?: string | null
          scheduled_at?: string
          sent?: boolean | null
          sent_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_schedules_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_schedules_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "training_events"
            referencedColumns: ["id"]
          },
        ]
      }
      email_settings: {
        Row: {
          body_template: string
          created_at: string | null
          event_type: string
          id: string
          is_enabled: boolean
          subject_template: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          body_template: string
          created_at?: string | null
          event_type: string
          id?: string
          is_enabled?: boolean
          subject_template: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          body_template?: string
          created_at?: string | null
          event_type?: string
          id?: string
          is_enabled?: boolean
          subject_template?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          created_at: string | null
          html_content: string
          id: string
          is_active: boolean | null
          name: string
          subject: string
          template_type: string
          updated_at: string | null
          variables: Json | null
        }
        Insert: {
          created_at?: string | null
          html_content: string
          id?: string
          is_active?: boolean | null
          name: string
          subject: string
          template_type: string
          updated_at?: string | null
          variables?: Json | null
        }
        Update: {
          created_at?: string | null
          html_content?: string
          id?: string
          is_active?: boolean | null
          name?: string
          subject?: string
          template_type?: string
          updated_at?: string | null
          variables?: Json | null
        }
        Relationships: []
      }
      internal_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          is_read: boolean
          message_type: string
          read_at: string | null
          recipient_id: string
          related_data: Json | null
          sender_id: string
          subject: string | null
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_read?: boolean
          message_type?: string
          read_at?: string | null
          recipient_id: string
          related_data?: Json | null
          sender_id: string
          subject?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_read?: boolean
          message_type?: string
          read_at?: string | null
          recipient_id?: string
          related_data?: Json | null
          sender_id?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "internal_messages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          current_uses: number | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          max_uses: number | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          current_uses?: number | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          current_uses?: number | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
        }
        Relationships: []
      }
      kpi_alert_thresholds: {
        Row: {
          critical_threshold: number
          id: string
          is_active: boolean | null
          metric_name: string
          updated_at: string | null
          updated_by: string | null
          warning_threshold: number
        }
        Insert: {
          critical_threshold: number
          id?: string
          is_active?: boolean | null
          metric_name: string
          updated_at?: string | null
          updated_by?: string | null
          warning_threshold: number
        }
        Update: {
          critical_threshold?: number
          id?: string
          is_active?: boolean | null
          metric_name?: string
          updated_at?: string | null
          updated_by?: string | null
          warning_threshold?: number
        }
        Relationships: [
          {
            foreignKeyName: "kpi_alert_thresholds_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kpi_performance_reports: {
        Row: {
          additional_notes: string | null
          ai_suggestions: string[] | null
          ai_summary: string | null
          clinic_id: string
          cm_id: string
          created_at: string
          delta_accept_pct: number | null
          delta_ticket_pct: number | null
          id: string
          q1_main_cause: string | null
          q2_specific_moment: string | null
          q3_patient_objections: string | null
          q4_self_evaluation: number | null
          q5_support_needed: string | null
          status: string | null
          submitted_at: string | null
          tutor_action_taken: string | null
          tutor_notified_at: string | null
          week_number: number
          weekly_data_id: string | null
          year: number
        }
        Insert: {
          additional_notes?: string | null
          ai_suggestions?: string[] | null
          ai_summary?: string | null
          clinic_id: string
          cm_id: string
          created_at?: string
          delta_accept_pct?: number | null
          delta_ticket_pct?: number | null
          id?: string
          q1_main_cause?: string | null
          q2_specific_moment?: string | null
          q3_patient_objections?: string | null
          q4_self_evaluation?: number | null
          q5_support_needed?: string | null
          status?: string | null
          submitted_at?: string | null
          tutor_action_taken?: string | null
          tutor_notified_at?: string | null
          week_number: number
          weekly_data_id?: string | null
          year?: number
        }
        Update: {
          additional_notes?: string | null
          ai_suggestions?: string[] | null
          ai_summary?: string | null
          clinic_id?: string
          cm_id?: string
          created_at?: string
          delta_accept_pct?: number | null
          delta_ticket_pct?: number | null
          id?: string
          q1_main_cause?: string | null
          q2_specific_moment?: string | null
          q3_patient_objections?: string | null
          q4_self_evaluation?: number | null
          q5_support_needed?: string | null
          status?: string | null
          submitted_at?: string | null
          tutor_action_taken?: string | null
          tutor_notified_at?: string | null
          week_number?: number
          weekly_data_id?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "kpi_performance_reports_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kpi_performance_reports_cm_id_fkey"
            columns: ["cm_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kpi_performance_reports_weekly_data_id_fkey"
            columns: ["weekly_data_id"]
            isOneToOne: false
            referencedRelation: "kpi_weekly_data"
            referencedColumns: ["id"]
          },
        ]
      }
      kpi_weekly_data: {
        Row: {
          accept_pv: number | null
          alert_severity: string | null
          alert_triggered: boolean | null
          clinic_id: string
          created_at: string
          created_by: string | null
          delta_accept_pct: number | null
          delta_ticket_pct: number | null
          id: string
          is_month_end: boolean | null
          month_number: number | null
          ticket_medio: number | null
          week_in_month: number | null
          week_number: number
          year: number
        }
        Insert: {
          accept_pv?: number | null
          alert_severity?: string | null
          alert_triggered?: boolean | null
          clinic_id: string
          created_at?: string
          created_by?: string | null
          delta_accept_pct?: number | null
          delta_ticket_pct?: number | null
          id?: string
          is_month_end?: boolean | null
          month_number?: number | null
          ticket_medio?: number | null
          week_in_month?: number | null
          week_number: number
          year?: number
        }
        Update: {
          accept_pv?: number | null
          alert_severity?: string | null
          alert_triggered?: boolean | null
          clinic_id?: string
          created_at?: string
          created_by?: string | null
          delta_accept_pct?: number | null
          delta_ticket_pct?: number | null
          id?: string
          is_month_end?: boolean | null
          month_number?: number | null
          ticket_medio?: number | null
          week_in_month?: number | null
          week_number?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "kpi_weekly_data_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kpi_weekly_data_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      likes: {
        Row: {
          created_at: string
          device_id: string
          id: string
          video_id: string
        }
        Insert: {
          created_at?: string
          device_id: string
          id?: string
          video_id: string
        }
        Update: {
          created_at?: string
          device_id?: string
          id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "likes_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_sends: {
        Row: {
          completed_at: string | null
          created_at: string | null
          created_by: string | null
          failed_count: number | null
          html_content: string
          id: string
          recipient_count: number | null
          recipient_filter: string
          sent_count: number | null
          status: string | null
          subject: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          failed_count?: number | null
          html_content: string
          id?: string
          recipient_count?: number | null
          recipient_filter?: string
          sent_count?: number | null
          status?: string | null
          subject: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          failed_count?: number | null
          html_content?: string
          id?: string
          recipient_count?: number | null
          recipient_filter?: string
          sent_count?: number | null
          status?: string | null
          subject?: string
        }
        Relationships: []
      }
      notification_logs: {
        Row: {
          body: string
          created_at: string | null
          event_type: string
          failure_count: number | null
          id: string
          recipients_count: number | null
          sent_by: string | null
          success_count: number | null
          title: string
          url: string | null
        }
        Insert: {
          body: string
          created_at?: string | null
          event_type: string
          failure_count?: number | null
          id?: string
          recipients_count?: number | null
          sent_by?: string | null
          success_count?: number | null
          title: string
          url?: string | null
        }
        Update: {
          body?: string
          created_at?: string | null
          event_type?: string
          failure_count?: number | null
          id?: string
          recipients_count?: number | null
          sent_by?: string | null
          success_count?: number | null
          title?: string
          url?: string | null
        }
        Relationships: []
      }
      notification_settings: {
        Row: {
          body_template: string
          created_at: string | null
          event_type: string
          icon_url: string | null
          id: string
          is_automatic: boolean | null
          title_template: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          body_template: string
          created_at?: string | null
          event_type: string
          icon_url?: string | null
          id?: string
          is_automatic?: boolean | null
          title_template: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          body_template?: string
          created_at?: string | null
          event_type?: string
          icon_url?: string | null
          id?: string
          is_automatic?: boolean | null
          title_template?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      pdf_chunks: {
        Row: {
          created_at: string
          id: string
          page_number: number
          pdf_path: string
          text_content: string
          theme_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          page_number: number
          pdf_path: string
          text_content: string
          theme_id: string
        }
        Update: {
          created_at?: string
          id?: string
          page_number?: number
          pdf_path?: string
          text_content?: string
          theme_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pdf_chunks_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "egoless_monthly_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      post_comments: {
        Row: {
          content: string
          created_at: string | null
          id: string
          post_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          post_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          post_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string | null
          comments_count: number
          content: string | null
          created_at: string | null
          id: string
          image_url: string | null
          is_pinned: boolean | null
          is_published: boolean | null
          likes_count: number
          title: string
          updated_at: string | null
          video_url: string | null
        }
        Insert: {
          author_id?: string | null
          comments_count?: number
          content?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          is_pinned?: boolean | null
          is_published?: boolean | null
          likes_count?: number
          title: string
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          author_id?: string | null
          comments_count?: number
          content?: string | null
          created_at?: string | null
          id?: string
          image_url?: string | null
          is_pinned?: boolean | null
          is_published?: boolean | null
          likes_count?: number
          title?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          activation_confirmed_at: string | null
          activation_confirmed_by: string | null
          created_at: string
          credentials_status: string | null
          email: string | null
          first_name: string | null
          fiscal_code: string | null
          has_primoup_credentials: boolean | null
          id: string
          last_name: string | null
          must_change_password: boolean | null
          primoup_password: string | null
          primoup_username: string | null
          welcome_email_sent_at: string | null
        }
        Insert: {
          activation_confirmed_at?: string | null
          activation_confirmed_by?: string | null
          created_at?: string
          credentials_status?: string | null
          email?: string | null
          first_name?: string | null
          fiscal_code?: string | null
          has_primoup_credentials?: boolean | null
          id: string
          last_name?: string | null
          must_change_password?: boolean | null
          primoup_password?: string | null
          primoup_username?: string | null
          welcome_email_sent_at?: string | null
        }
        Update: {
          activation_confirmed_at?: string | null
          activation_confirmed_by?: string | null
          created_at?: string
          credentials_status?: string | null
          email?: string | null
          first_name?: string | null
          fiscal_code?: string | null
          has_primoup_credentials?: boolean | null
          id?: string
          last_name?: string | null
          must_change_password?: boolean | null
          primoup_password?: string | null
          primoup_username?: string | null
          welcome_email_sent_at?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string | null
          device_id: string | null
          endpoint: string
          id: string
          p256dh: string
          user_id: string | null
        }
        Insert: {
          auth: string
          created_at?: string | null
          device_id?: string | null
          endpoint: string
          id?: string
          p256dh: string
          user_id?: string | null
        }
        Update: {
          auth?: string
          created_at?: string | null
          device_id?: string | null
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string | null
        }
        Relationships: []
      }
      roleplay_pre_surveys: {
        Row: {
          id: string
          main_difficulties: string | null
          motivation_level: number | null
          practical_application: number | null
          question_for_tutor: string | null
          roleplay_scenario: string | null
          session_id: string
          submitted_at: string | null
          theme_understanding: number | null
          topic_to_deepen: string | null
          user_id: string
        }
        Insert: {
          id?: string
          main_difficulties?: string | null
          motivation_level?: number | null
          practical_application?: number | null
          question_for_tutor?: string | null
          roleplay_scenario?: string | null
          session_id: string
          submitted_at?: string | null
          theme_understanding?: number | null
          topic_to_deepen?: string | null
          user_id: string
        }
        Update: {
          id?: string
          main_difficulties?: string | null
          motivation_level?: number | null
          practical_application?: number | null
          question_for_tutor?: string | null
          roleplay_scenario?: string | null
          session_id?: string
          submitted_at?: string | null
          theme_understanding?: number | null
          topic_to_deepen?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_session"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "egoless_roleplay_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_answers: {
        Row: {
          choice_value: string | null
          created_at: string | null
          id: string
          question_id: string
          rating_value: number | null
          response_id: string
          text_value: string | null
        }
        Insert: {
          choice_value?: string | null
          created_at?: string | null
          id?: string
          question_id: string
          rating_value?: number | null
          response_id: string
          text_value?: string | null
        }
        Update: {
          choice_value?: string | null
          created_at?: string | null
          id?: string
          question_id?: string
          rating_value?: number | null
          response_id?: string
          text_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "survey_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "survey_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_answers_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "survey_responses"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_questions: {
        Row: {
          category: string | null
          created_at: string | null
          id: string
          is_required: boolean | null
          options: Json | null
          question_text: string
          question_type: string
          sort_order: number | null
          survey_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          id?: string
          is_required?: boolean | null
          options?: Json | null
          question_text: string
          question_type?: string
          sort_order?: number | null
          survey_id: string
        }
        Update: {
          category?: string | null
          created_at?: string | null
          id?: string
          is_required?: boolean | null
          options?: Json | null
          question_text?: string
          question_type?: string
          sort_order?: number | null
          survey_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_questions_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_responses: {
        Row: {
          id: string
          submitted_at: string | null
          survey_id: string
          user_id: string | null
        }
        Insert: {
          id?: string
          submitted_at?: string | null
          survey_id: string
          user_id?: string | null
        }
        Update: {
          id?: string
          submitted_at?: string | null
          survey_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "survey_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_sends: {
        Row: {
          email_sent_count: number | null
          id: string
          push_sent_count: number | null
          sent_at: string | null
          sent_by: string | null
          survey_id: string
          total_recipients: number | null
        }
        Insert: {
          email_sent_count?: number | null
          id?: string
          push_sent_count?: number | null
          sent_at?: string | null
          sent_by?: string | null
          survey_id: string
          total_recipients?: number | null
        }
        Update: {
          email_sent_count?: number | null
          id?: string
          push_sent_count?: number | null
          sent_at?: string | null
          sent_by?: string | null
          survey_id?: string
          total_recipients?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "survey_sends_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_sends_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      surveys: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean | null
          title: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          title: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "surveys_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      training_events: {
        Row: {
          clinic_name: string | null
          created_at: string | null
          end_time: string
          event_date: string
          event_type: string
          id: string
          location: string
          notes: string | null
          participants: string[]
          participants_data: Json | null
          start_time: string
          trainer: string
        }
        Insert: {
          clinic_name?: string | null
          created_at?: string | null
          end_time: string
          event_date: string
          event_type: string
          id?: string
          location: string
          notes?: string | null
          participants?: string[]
          participants_data?: Json | null
          start_time: string
          trainer: string
        }
        Update: {
          clinic_name?: string | null
          created_at?: string | null
          end_time?: string
          event_date?: string
          event_type?: string
          id?: string
          location?: string
          notes?: string | null
          participants?: string[]
          participants_data?: Json | null
          start_time?: string
          trainer?: string
        }
        Relationships: []
      }
      training_feedback: {
        Row: {
          comments: string | null
          content_clarity: number | null
          created_at: string
          email_sent_at: string | null
          feedback_completed_at: string | null
          id: string
          knowledge_after: number | null
          knowledge_before: number | null
          notification_sent_at: string | null
          overall_satisfaction: number | null
          topics_to_deepen: string | null
          trainer_rating: number | null
          training_completed_at: string | null
          training_event_id: string
          user_id: string
          would_recommend: number | null
        }
        Insert: {
          comments?: string | null
          content_clarity?: number | null
          created_at?: string
          email_sent_at?: string | null
          feedback_completed_at?: string | null
          id?: string
          knowledge_after?: number | null
          knowledge_before?: number | null
          notification_sent_at?: string | null
          overall_satisfaction?: number | null
          topics_to_deepen?: string | null
          trainer_rating?: number | null
          training_completed_at?: string | null
          training_event_id: string
          user_id: string
          would_recommend?: number | null
        }
        Update: {
          comments?: string | null
          content_clarity?: number | null
          created_at?: string
          email_sent_at?: string | null
          feedback_completed_at?: string | null
          id?: string
          knowledge_after?: number | null
          knowledge_before?: number | null
          notification_sent_at?: string | null
          overall_satisfaction?: number | null
          topics_to_deepen?: string | null
          trainer_rating?: number | null
          training_completed_at?: string | null
          training_event_id?: string
          user_id?: string
          would_recommend?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "training_feedback_training_event_id_fkey"
            columns: ["training_event_id"]
            isOneToOne: false
            referencedRelation: "training_events"
            referencedColumns: ["id"]
          },
        ]
      }
      user_activity_feed: {
        Row: {
          created_at: string | null
          event_data: Json | null
          event_type: string
          id: string
          user_id: string | null
          visibility: string | null
        }
        Insert: {
          created_at?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          user_id?: string | null
          visibility?: string | null
        }
        Update: {
          created_at?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          user_id?: string | null
          visibility?: string | null
        }
        Relationships: []
      }
      user_clinic_associations: {
        Row: {
          clinic_id: string
          created_at: string
          id: string
          is_primary: boolean | null
          user_id: string
        }
        Insert: {
          clinic_id: string
          created_at?: string
          id?: string
          is_primary?: boolean | null
          user_id: string
        }
        Update: {
          clinic_id?: string
          created_at?: string
          id?: string
          is_primary?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_clinic_associations_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      user_daily_streaks: {
        Row: {
          created_at: string | null
          current_streak: number | null
          id: string
          last_activity_date: string | null
          longest_streak: number | null
          streak_started_at: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          current_streak?: number | null
          id?: string
          last_activity_date?: string | null
          longest_streak?: number | null
          streak_started_at?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_streak?: number | null
          id?: string
          last_activity_date?: string | null
          longest_streak?: number | null
          streak_started_at?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          body: string
          created_at: string
          event_type: string
          id: string
          read_at: string | null
          title: string
          url: string | null
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          event_type?: string
          id?: string
          read_at?: string | null
          title: string
          url?: string | null
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          event_type?: string
          id?: string
          read_at?: string | null
          title?: string
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      videos: {
        Row: {
          author: string | null
          category: string | null
          clinic: string | null
          created_at: string
          duration: string | null
          expires_at: string | null
          id: string
          likes_count: number
          order_index: number | null
          thumbnail_url: string | null
          title: string
          type: Database["public"]["Enums"]["video_type"]
          video_url: string
          views_count: number
        }
        Insert: {
          author?: string | null
          category?: string | null
          clinic?: string | null
          created_at?: string
          duration?: string | null
          expires_at?: string | null
          id?: string
          likes_count?: number
          order_index?: number | null
          thumbnail_url?: string | null
          title: string
          type: Database["public"]["Enums"]["video_type"]
          video_url: string
          views_count?: number
        }
        Update: {
          author?: string | null
          category?: string | null
          clinic?: string | null
          created_at?: string
          duration?: string | null
          expires_at?: string | null
          id?: string
          likes_count?: number
          order_index?: number | null
          thumbnail_url?: string | null
          title?: string
          type?: Database["public"]["Enums"]["video_type"]
          video_url?: string
          views_count?: number
        }
        Relationships: []
      }
      views: {
        Row: {
          created_at: string
          device_id: string
          id: string
          video_id: string
        }
        Insert: {
          created_at?: string
          device_id: string
          id?: string
          video_id: string
        }
        Update: {
          created_at?: string
          device_id?: string
          id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "views_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      course_click_counts: {
        Row: {
          course_id: string | null
          total_clicks: number | null
          unique_clicks: number | null
        }
        Relationships: [
          {
            foreignKeyName: "course_clicks_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      calculate_clinic_score: {
        Args: {
          baseline_accept: number
          baseline_ticket: number
          current_accept: number
          current_ticket: number
        }
        Returns: number
      }
      get_clinic_cms: {
        Args: { p_clinic_ids: string[] }
        Returns: {
          clinic_id: string
          cm_user_id: string
          first_name: string
          last_name: string
        }[]
      }
      get_group_clinic_cms: {
        Args: { p_group_id: string }
        Returns: {
          clinic_id: string
          cm_user_id: string
          email: string
          first_name: string
          last_name: string
        }[]
      }
      get_group_user_emails: {
        Args: { p_group_id: string }
        Returns: {
          email: string
          first_name: string
          user_id: string
        }[]
      }
      get_group_user_ids: { Args: { p_group_id: string }; Returns: string[] }
      get_profiles_for_messaging: {
        Args: never
        Returns: {
          email: string
          first_name: string
          id: string
          last_name: string
        }[]
      }
      get_user_contest_attempts: {
        Args: { p_contest_id: string; p_user_id: string }
        Returns: number
      }
      get_user_egoless_group: { Args: { user_id: string }; Returns: string }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_simulator_points: {
        Args: {
          p_month?: number
          p_points?: number
          p_user_id: string
          p_year?: number
        }
        Returns: undefined
      }
      increment_simulator_wallet: {
        Args: {
          p_amount: number
          p_contest_id: string
          p_is_ok: boolean
          p_user_id: string
        }
        Returns: undefined
      }
      is_admin_or_hq: { Args: { _user_id: string }; Returns: boolean }
      is_tutor_of_group: {
        Args: { p_group_id: string; p_user_id: string }
        Returns: boolean
      }
      update_user_streak: { Args: { p_user_id: string }; Returns: undefined }
    }
    Enums: {
      app_role:
        | "cm"
        | "am"
        | "aso"
        | "rec"
        | "hq"
        | "admin"
        | "medico"
        | "tutor_commerciale"
        | "tutor"
      video_type: "story" | "reel" | "tutorial" | "medico_tutorial"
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
      app_role: [
        "cm",
        "am",
        "aso",
        "rec",
        "hq",
        "admin",
        "medico",
        "tutor_commerciale",
        "tutor",
      ],
      video_type: ["story", "reel", "tutorial", "medico_tutorial"],
    },
  },
} as const
