export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "courses": {
                  Row: {
                    "capacity": number,"created_at": string,"created_by_id": string | null,"description": string | null,"id": string,"is_active": boolean,"level": string,"mode": Database["public"]['Enums']["enum_course_mode"],"name": string,"student_hourly_rate": number,"tutor_hourly_rate": number,"tutor_id": string,"updated_at": string,"updated_by_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity": number,"created_at"?: string,"created_by_id"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean,"level": string,"mode": Database["public"]['Enums']["enum_course_mode"],"name": string,"student_hourly_rate": number,"tutor_hourly_rate": number,"tutor_id": string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Update: {
                    "capacity"?: number,"created_at"?: string,"created_by_id"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean,"level"?: string,"mode"?: Database["public"]['Enums']["enum_course_mode"],"name"?: string,"student_hourly_rate"?: number,"tutor_hourly_rate"?: number,"tutor_id"?: string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "courses_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "courses_tutor_id_fkey"
      columns: ["tutor_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "courses_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"documents": {
                  Row: {
                    "created_at": string,"created_by_id": string | null,"file_name": string,"id": string,"mime_type": string,"size_bytes": number,"storage_path": string,"type": Database["public"]['Enums']["enum_document_type"],"updated_at": string,"updated_by_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by_id"?: string | null,"file_name": string,"id"?: string,"mime_type": string,"size_bytes": number,"storage_path": string,"type": Database["public"]['Enums']["enum_document_type"],"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by_id"?: string | null,"file_name"?: string,"id"?: string,"mime_type"?: string,"size_bytes"?: number,"storage_path"?: string,"type"?: Database["public"]['Enums']["enum_document_type"],"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "documents_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"logbook_item_notes": {
                  Row: {
                    "created_at": string,"created_by_id": string | null,"id": string,"logbook_item_id": string,"note": string,"student_id": string,"updated_at": string,"updated_by_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by_id"?: string | null,"id"?: string,"logbook_item_id": string,"note": string,"student_id": string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by_id"?: string | null,"id"?: string,"logbook_item_id"?: string,"note"?: string,"student_id"?: string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "logbook_item_notes_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "logbook_item_notes_logbook_item_id_fkey"
      columns: ["logbook_item_id"]
isOneToOne: false
      referencedRelation: "logbook_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "logbook_item_notes_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "logbook_item_notes_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"logbook_items": {
                  Row: {
                    "activities": string | null,"created_at": string,"created_by_id": string | null,"id": string,"logbook_id": string,"observation": string | null,"recommendation": string | null,"schedule_id": string,"topic": string | null,"updated_at": string,"updated_by_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activities"?: string | null,"created_at"?: string,"created_by_id"?: string | null,"id"?: string,"logbook_id": string,"observation"?: string | null,"recommendation"?: string | null,"schedule_id": string,"topic"?: string | null,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Update: {
                    "activities"?: string | null,"created_at"?: string,"created_by_id"?: string | null,"id"?: string,"logbook_id"?: string,"observation"?: string | null,"recommendation"?: string | null,"schedule_id"?: string,"topic"?: string | null,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "logbook_items_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "logbook_items_logbook_id_fkey"
      columns: ["logbook_id"]
isOneToOne: false
      referencedRelation: "logbooks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "logbook_items_schedule_id_fkey"
      columns: ["schedule_id"]
isOneToOne: true
      referencedRelation: "get_schedules_for_student"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "logbook_items_schedule_id_fkey"
      columns: ["schedule_id"]
isOneToOne: true
      referencedRelation: "schedules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "logbook_items_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"logbooks": {
                  Row: {
                    "approved_at": string | null,"approved_by_id": string | null,"course_id": string,"created_at": string,"created_by_id": string | null,"id": string,"month": string,"status": Database["public"]['Enums']["enum_logbook_status"],"status_history": NonNullable<Json>,"updated_at": string,"updated_by_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"approved_by_id"?: string | null,"course_id": string,"created_at"?: string,"created_by_id"?: string | null,"id"?: string,"month": string,"status"?: Database["public"]['Enums']["enum_logbook_status"],"status_history"?: NonNullable<Json>,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Update: {
                    "approved_at"?: string | null,"approved_by_id"?: string | null,"course_id"?: string,"created_at"?: string,"created_by_id"?: string | null,"id"?: string,"month"?: string,"status"?: Database["public"]['Enums']["enum_logbook_status"],"status_history"?: NonNullable<Json>,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "logbooks_approved_by_id_fkey"
      columns: ["approved_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "logbooks_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "logbooks_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "get_courses_for_student"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "logbooks_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "get_courses_for_tutor"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "logbooks_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "logbooks_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"logs": {
                  Row: {
                    "action": Database["public"]['Enums']["enum_log_action"],"after": Json | null,"before": Json | null,"created_at": string,"created_by_id": string | null,"id": string,"note": string | null,"ref": string,"ref_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": Database["public"]['Enums']["enum_log_action"],"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"created_by_id"?: string | null,"id"?: string,"note"?: string | null,"ref": string,"ref_id": string
                  }
                  Update: {
                    "action"?: Database["public"]['Enums']["enum_log_action"],"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"created_by_id"?: string | null,"id"?: string,"note"?: string | null,"ref"?: string,"ref_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "logs_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string,"created_at": string,"created_by_id": string | null,"id": string,"link": string | null,"read_at": string | null,"title": string,"updated_at": string,"updated_by_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"created_by_id"?: string | null,"id"?: string,"link"?: string | null,"read_at"?: string | null,"title": string,"updated_at"?: string,"updated_by_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"created_by_id"?: string | null,"id"?: string,"link"?: string | null,"read_at"?: string | null,"title"?: string,"updated_at"?: string,"updated_by_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"schedules": {
                  Row: {
                    "cancellation_reason": Database["public"]['Enums']["enum_cancellation_reason"] | null,"course_id": string,"created_at": string,"created_by_id": string | null,"duration_hours": number | null,"ends_at": string,"finished_at": string | null,"id": string,"started_at": string | null,"starts_at": string,"status": Database["public"]['Enums']["enum_schedule_status"],"status_history": NonNullable<Json>,"tutor_hourly_rate": number,"tutor_id": string,"updated_at": string,"updated_by_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cancellation_reason"?: Database["public"]['Enums']["enum_cancellation_reason"] | null,"course_id": string,"created_at"?: string,"created_by_id"?: string | null,"duration_hours"?: never,"ends_at": string,"finished_at"?: string | null,"id"?: string,"started_at"?: string | null,"starts_at": string,"status"?: Database["public"]['Enums']["enum_schedule_status"],"status_history"?: NonNullable<Json>,"tutor_hourly_rate": number,"tutor_id": string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Update: {
                    "cancellation_reason"?: Database["public"]['Enums']["enum_cancellation_reason"] | null,"course_id"?: string,"created_at"?: string,"created_by_id"?: string | null,"duration_hours"?: never,"ends_at"?: string,"finished_at"?: string | null,"id"?: string,"started_at"?: string | null,"starts_at"?: string,"status"?: Database["public"]['Enums']["enum_schedule_status"],"status_history"?: NonNullable<Json>,"tutor_hourly_rate"?: number,"tutor_id"?: string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "schedules_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedules_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "get_courses_for_student"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedules_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "get_courses_for_tutor"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedules_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedules_tutor_id_fkey"
      columns: ["tutor_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedules_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"student_courses": {
                  Row: {
                    "course_id": string,"created_at": string,"created_by_id": string | null,"id": string,"status": Database["public"]['Enums']["enum_student_course_status"],"student_id": string,"updated_at": string,"updated_by_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"created_by_id"?: string | null,"id"?: string,"status"?: Database["public"]['Enums']["enum_student_course_status"],"student_id": string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"created_by_id"?: string | null,"id"?: string,"status"?: Database["public"]['Enums']["enum_student_course_status"],"student_id"?: string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "student_courses_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_courses_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "get_courses_for_student"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_courses_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "get_courses_for_tutor"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_courses_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_courses_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_courses_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"student_payments": {
                  Row: {
                    "amount": number,"created_at": string,"created_by_id": string | null,"due_date": string,"hourly_rate": number,"hours": number,"id": string,"invoice_number": string,"paid_at": string | null,"payment_method": Database["public"]['Enums']["enum_payment_method"] | null,"payment_reference": string | null,"proof_document_id": string | null,"status": Database["public"]['Enums']["enum_payment_status"],"status_history": NonNullable<Json>,"student_course_id": string,"updated_at": string,"updated_by_id": string | null,"verified_by_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by_id"?: string | null,"due_date": string,"hourly_rate": number,"hours": number,"id"?: string,"invoice_number": string,"paid_at"?: string | null,"payment_method"?: Database["public"]['Enums']["enum_payment_method"] | null,"payment_reference"?: string | null,"proof_document_id"?: string | null,"status"?: Database["public"]['Enums']["enum_payment_status"],"status_history"?: NonNullable<Json>,"student_course_id": string,"updated_at"?: string,"updated_by_id"?: string | null,"verified_by_id"?: string | null
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by_id"?: string | null,"due_date"?: string,"hourly_rate"?: number,"hours"?: number,"id"?: string,"invoice_number"?: string,"paid_at"?: string | null,"payment_method"?: Database["public"]['Enums']["enum_payment_method"] | null,"payment_reference"?: string | null,"proof_document_id"?: string | null,"status"?: Database["public"]['Enums']["enum_payment_status"],"status_history"?: NonNullable<Json>,"student_course_id"?: string,"updated_at"?: string,"updated_by_id"?: string | null,"verified_by_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "student_payments_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_payments_proof_document_id_fkey"
      columns: ["proof_document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_payments_student_course_id_fkey"
      columns: ["student_course_id"]
isOneToOne: false
      referencedRelation: "get_student_course_hours"
      referencedColumns: ["student_course_id"]
    },{
      foreignKeyName: "student_payments_student_course_id_fkey"
      columns: ["student_course_id"]
isOneToOne: false
      referencedRelation: "student_courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_payments_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_payments_verified_by_id_fkey"
      columns: ["verified_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"student_schedules": {
                  Row: {
                    "created_at": string,"created_by_id": string | null,"hourly_rate": number,"hours": number,"id": string,"schedule_id": string,"student_id": string,"student_payment_id": string,"updated_at": string,"updated_by_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by_id"?: string | null,"hourly_rate": number,"hours": number,"id"?: string,"schedule_id": string,"student_id": string,"student_payment_id": string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by_id"?: string | null,"hourly_rate"?: number,"hours"?: number,"id"?: string,"schedule_id"?: string,"student_id"?: string,"student_payment_id"?: string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "student_schedules_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_schedules_schedule_id_fkey"
      columns: ["schedule_id"]
isOneToOne: false
      referencedRelation: "get_schedules_for_student"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_schedules_schedule_id_fkey"
      columns: ["schedule_id"]
isOneToOne: false
      referencedRelation: "schedules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_schedules_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_schedules_student_payment_id_fkey"
      columns: ["student_payment_id"]
isOneToOne: false
      referencedRelation: "student_payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_schedules_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"tutor_earnings": {
                  Row: {
                    "amount": number,"created_at": string,"created_by_id": string | null,"hourly_rate": number,"hours": number,"id": string,"schedule_id": string,"tutor_id": string,"tutor_payment_id": string,"updated_at": string,"updated_by_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by_id"?: string | null,"hourly_rate": number,"hours": number,"id"?: string,"schedule_id": string,"tutor_id": string,"tutor_payment_id": string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by_id"?: string | null,"hourly_rate"?: number,"hours"?: number,"id"?: string,"schedule_id"?: string,"tutor_id"?: string,"tutor_payment_id"?: string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tutor_earnings_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tutor_earnings_schedule_id_fkey"
      columns: ["schedule_id"]
isOneToOne: true
      referencedRelation: "get_schedules_for_student"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tutor_earnings_schedule_id_fkey"
      columns: ["schedule_id"]
isOneToOne: true
      referencedRelation: "schedules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tutor_earnings_tutor_id_fkey"
      columns: ["tutor_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tutor_earnings_tutor_payment_id_fkey"
      columns: ["tutor_payment_id"]
isOneToOne: false
      referencedRelation: "tutor_payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tutor_earnings_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"tutor_payments": {
                  Row: {
                    "amount": number,"created_at": string,"created_by_id": string | null,"id": string,"logbook_id": string,"paid_at": string | null,"paid_by_id": string | null,"payment_method": Database["public"]['Enums']["enum_payment_method"] | null,"payment_number": string,"payment_reference": string | null,"proof_document_id": string | null,"status": Database["public"]['Enums']["enum_payment_status"],"status_history": NonNullable<Json>,"tutor_id": string,"updated_at": string,"updated_by_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by_id"?: string | null,"id"?: string,"logbook_id": string,"paid_at"?: string | null,"paid_by_id"?: string | null,"payment_method"?: Database["public"]['Enums']["enum_payment_method"] | null,"payment_number": string,"payment_reference"?: string | null,"proof_document_id"?: string | null,"status"?: Database["public"]['Enums']["enum_payment_status"],"status_history"?: NonNullable<Json>,"tutor_id": string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by_id"?: string | null,"id"?: string,"logbook_id"?: string,"paid_at"?: string | null,"paid_by_id"?: string | null,"payment_method"?: Database["public"]['Enums']["enum_payment_method"] | null,"payment_number"?: string,"payment_reference"?: string | null,"proof_document_id"?: string | null,"status"?: Database["public"]['Enums']["enum_payment_status"],"status_history"?: NonNullable<Json>,"tutor_id"?: string,"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tutor_payments_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tutor_payments_logbook_id_fkey"
      columns: ["logbook_id"]
isOneToOne: false
      referencedRelation: "logbooks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tutor_payments_paid_by_id_fkey"
      columns: ["paid_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tutor_payments_proof_document_id_fkey"
      columns: ["proof_document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tutor_payments_tutor_id_fkey"
      columns: ["tutor_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tutor_payments_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"users": {
                  Row: {
                    "created_at": string,"created_by_id": string | null,"email": string,"id": string,"is_active": boolean,"name": string,"role": Database["public"]['Enums']["enum_user_role"],"updated_at": string,"updated_by_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by_id"?: string | null,"email": string,"id": string,"is_active"?: boolean,"name": string,"role": Database["public"]['Enums']["enum_user_role"],"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by_id"?: string | null,"email"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"role"?: Database["public"]['Enums']["enum_user_role"],"updated_at"?: string,"updated_by_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "users_created_by_id_fkey"
      columns: ["created_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "users_updated_by_id_fkey"
      columns: ["updated_by_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "get_courses_for_student": {
                  Row: {
                    "capacity": number,"created_at": string,"description": string | null,"id": string,"is_active": boolean,"level": string,"mode": Database["public"]['Enums']["enum_course_mode"],"name": string,"seats_taken": number | null,"student_hourly_rate": number,"tutor_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                           "capacity"?: number | null,"created_at"?: string | null,"description"?: string | null,"id"?: string | null,"is_active"?: boolean | null,"level"?: string | null,"mode"?: Database["public"]['Enums']["enum_course_mode"] | null,"name"?: string | null,"seats_taken"?: never,"student_hourly_rate"?: number | null,"tutor_id"?: string | null,"updated_at"?: string | null
                         }
                        Update: {
                           "capacity"?: number | null,"created_at"?: string | null,"description"?: string | null,"id"?: string | null,"is_active"?: boolean | null,"level"?: string | null,"mode"?: Database["public"]['Enums']["enum_course_mode"] | null,"name"?: string | null,"seats_taken"?: never,"student_hourly_rate"?: number | null,"tutor_id"?: string | null,"updated_at"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "courses_tutor_id_fkey"
      columns: ["tutor_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"get_courses_for_tutor": {
                  Row: {
                    "capacity": number,"created_at": string,"description": string | null,"id": string,"is_active": boolean,"level": string,"mode": Database["public"]['Enums']["enum_course_mode"],"name": string,"tutor_hourly_rate": number,"tutor_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                           "capacity"?: number | null,"created_at"?: string | null,"description"?: string | null,"id"?: string | null,"is_active"?: boolean | null,"level"?: string | null,"mode"?: Database["public"]['Enums']["enum_course_mode"] | null,"name"?: string | null,"tutor_hourly_rate"?: number | null,"tutor_id"?: string | null,"updated_at"?: string | null
                         }
                        Update: {
                           "capacity"?: number | null,"created_at"?: string | null,"description"?: string | null,"id"?: string | null,"is_active"?: boolean | null,"level"?: string | null,"mode"?: Database["public"]['Enums']["enum_course_mode"] | null,"name"?: string | null,"tutor_hourly_rate"?: number | null,"tutor_id"?: string | null,"updated_at"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "courses_tutor_id_fkey"
      columns: ["tutor_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"get_schedule_participants": {
                  Row: {
                    "hours": number | null,"schedule_id": string,"student_id": string,"student_name": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "student_schedules_schedule_id_fkey"
      columns: ["schedule_id"]
isOneToOne: false
      referencedRelation: "get_schedules_for_student"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_schedules_schedule_id_fkey"
      columns: ["schedule_id"]
isOneToOne: false
      referencedRelation: "schedules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_schedules_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"get_schedules_for_student": {
                  Row: {
                    "cancellation_reason": Database["public"]['Enums']["enum_cancellation_reason"] | null,"course_id": string,"created_at": string,"duration_hours": number | null,"ends_at": string,"finished_at": string | null,"id": string,"started_at": string | null,"starts_at": string,"status": Database["public"]['Enums']["enum_schedule_status"],"status_history": NonNullable<Json>,"tutor_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                           "cancellation_reason"?: Database["public"]['Enums']["enum_cancellation_reason"] | null,"course_id"?: string | null,"created_at"?: string | null,"duration_hours"?: number | null,"ends_at"?: string | null,"finished_at"?: string | null,"id"?: string | null,"started_at"?: string | null,"starts_at"?: string | null,"status"?: Database["public"]['Enums']["enum_schedule_status"] | null,"status_history"?: Json | null,"tutor_id"?: string | null,"updated_at"?: string | null
                         }
                        Update: {
                           "cancellation_reason"?: Database["public"]['Enums']["enum_cancellation_reason"] | null,"course_id"?: string | null,"created_at"?: string | null,"duration_hours"?: number | null,"ends_at"?: string | null,"finished_at"?: string | null,"id"?: string | null,"started_at"?: string | null,"starts_at"?: string | null,"status"?: Database["public"]['Enums']["enum_schedule_status"] | null,"status_history"?: Json | null,"tutor_id"?: string | null,"updated_at"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "schedules_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedules_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "get_courses_for_student"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedules_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "get_courses_for_tutor"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedules_tutor_id_fkey"
      columns: ["tutor_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"get_student_course_hours": {
                  Row: {
                    "course_id": string,"purchased_hours": number | null,"remaining_hours": number | null,"status": Database["public"]['Enums']["enum_student_course_status"],"student_course_id": string,"student_id": string,"student_name": string,"used_hours": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "student_courses_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_courses_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "get_courses_for_student"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_courses_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "get_courses_for_tutor"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "student_courses_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "approve_logbook":
{ Args: { "logbook_id": string,"note"?: string }; Returns: {
              "approved_at": string | null,
"approved_by_id": string | null,
"course_id": string,
"created_at": string,
"created_by_id": string | null,
"id": string,
"month": string,
"status": Database["public"]['Enums']["enum_logbook_status"],
"status_history": NonNullable<Json>,
"updated_at": string,
"updated_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "logbooks"
        isOneToOne: true
        isSetofReturn: false
      } },
"cancel_schedule":
{ Args: { "note"?: string,"reason": Database["public"]['Enums']["enum_cancellation_reason"],"schedule_id": string }; Returns: {
              "cancellation_reason": Database["public"]['Enums']["enum_cancellation_reason"] | null,
"course_id": string,
"created_at": string,
"created_by_id": string | null,
"duration_hours": number | null,
"ends_at": string,
"finished_at": string | null,
"id": string,
"started_at": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["enum_schedule_status"],
"status_history": NonNullable<Json>,
"tutor_hourly_rate": number,
"tutor_id": string,
"updated_at": string,
"updated_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "schedules"
        isOneToOne: true
        isSetofReturn: false
      } },
"complete_missed_schedule":
{ Args: { "note": string,"schedule_id": string }; Returns: {
              "cancellation_reason": Database["public"]['Enums']["enum_cancellation_reason"] | null,
"course_id": string,
"created_at": string,
"created_by_id": string | null,
"duration_hours": number | null,
"ends_at": string,
"finished_at": string | null,
"id": string,
"started_at": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["enum_schedule_status"],
"status_history": NonNullable<Json>,
"tutor_hourly_rate": number,
"tutor_id": string,
"updated_at": string,
"updated_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "schedules"
        isOneToOne: true
        isSetofReturn: false
      } },
"complete_tutor_payments":
{ Args: { "file_name"?: string,"mime_type"?: string,"paid_at"?: string,"payment_method": Database["public"]['Enums']["enum_payment_method"],"payment_reference"?: string,"size_bytes"?: number,"storage_path"?: string,"tutor_payment_ids": (string)[] }; Returns: {
              "amount": number,
"created_at": string,
"created_by_id": string | null,
"id": string,
"logbook_id": string,
"paid_at": string | null,
"paid_by_id": string | null,
"payment_method": Database["public"]['Enums']["enum_payment_method"] | null,
"payment_number": string,
"payment_reference": string | null,
"proof_document_id": string | null,
"status": Database["public"]['Enums']["enum_payment_status"],
"status_history": NonNullable<Json>,
"tutor_id": string,
"updated_at": string,
"updated_by_id": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "tutor_payments"
        isOneToOne: false
        isSetofReturn: true
      } },
"create_course":
{ Args: { "capacity": number,"description"?: string,"is_active": boolean,"level": string,"mode": Database["public"]['Enums']["enum_course_mode"],"name": string,"student_hourly_rate": number,"tutor_hourly_rate": number,"tutor_id": string }; Returns: {
              "capacity": number,
"created_at": string,
"created_by_id": string | null,
"description": string | null,
"id": string,
"is_active": boolean,
"level": string,
"mode": Database["public"]['Enums']["enum_course_mode"],
"name": string,
"student_hourly_rate": number,
"tutor_hourly_rate": number,
"tutor_id": string,
"updated_at": string,
"updated_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "courses"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_schedule":
{ Args: { "course_id": string,"ends_at": string,"note"?: string,"starts_at": string,"tutor_id"?: string }; Returns: {
              "cancellation_reason": Database["public"]['Enums']["enum_cancellation_reason"] | null,
"course_id": string,
"created_at": string,
"created_by_id": string | null,
"duration_hours": number | null,
"ends_at": string,
"finished_at": string | null,
"id": string,
"started_at": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["enum_schedule_status"],
"status_history": NonNullable<Json>,
"tutor_hourly_rate": number,
"tutor_id": string,
"updated_at": string,
"updated_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "schedules"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_student_course":
{ Args: { "course_id": string,"hours": number }; Returns: {
              "amount": number,
"created_at": string,
"created_by_id": string | null,
"due_date": string,
"hourly_rate": number,
"hours": number,
"id": string,
"invoice_number": string,
"paid_at": string | null,
"payment_method": Database["public"]['Enums']["enum_payment_method"] | null,
"payment_reference": string | null,
"proof_document_id": string | null,
"status": Database["public"]['Enums']["enum_payment_status"],
"status_history": NonNullable<Json>,
"student_course_id": string,
"updated_at": string,
"updated_by_id": string | null,
"verified_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "student_payments"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_student_payment":
{ Args: { "hours": number,"student_course_id": string }; Returns: {
              "amount": number,
"created_at": string,
"created_by_id": string | null,
"due_date": string,
"hourly_rate": number,
"hours": number,
"id": string,
"invoice_number": string,
"paid_at": string | null,
"payment_method": Database["public"]['Enums']["enum_payment_method"] | null,
"payment_reference": string | null,
"proof_document_id": string | null,
"status": Database["public"]['Enums']["enum_payment_status"],
"status_history": NonNullable<Json>,
"student_course_id": string,
"updated_at": string,
"updated_by_id": string | null,
"verified_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "student_payments"
        isOneToOne: true
        isSetofReturn: false
      } },
"finish_schedule":
{ Args: { "schedule_id": string }; Returns: {
              "cancellation_reason": Database["public"]['Enums']["enum_cancellation_reason"] | null,
"course_id": string,
"created_at": string,
"created_by_id": string | null,
"duration_hours": number | null,
"ends_at": string,
"finished_at": string | null,
"id": string,
"started_at": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["enum_schedule_status"],
"status_history": NonNullable<Json>,
"tutor_hourly_rate": number,
"tutor_id": string,
"updated_at": string,
"updated_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "schedules"
        isOneToOne: true
        isSetofReturn: false
      } },
"reject_student_payment":
{ Args: { "note": string,"student_payment_id": string }; Returns: {
              "amount": number,
"created_at": string,
"created_by_id": string | null,
"due_date": string,
"hourly_rate": number,
"hours": number,
"id": string,
"invoice_number": string,
"paid_at": string | null,
"payment_method": Database["public"]['Enums']["enum_payment_method"] | null,
"payment_reference": string | null,
"proof_document_id": string | null,
"status": Database["public"]['Enums']["enum_payment_status"],
"status_history": NonNullable<Json>,
"student_course_id": string,
"updated_at": string,
"updated_by_id": string | null,
"verified_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "student_payments"
        isOneToOne: true
        isSetofReturn: false
      } },
"request_logbook_revision":
{ Args: { "logbook_id": string,"note": string }; Returns: {
              "approved_at": string | null,
"approved_by_id": string | null,
"course_id": string,
"created_at": string,
"created_by_id": string | null,
"id": string,
"month": string,
"status": Database["public"]['Enums']["enum_logbook_status"],
"status_history": NonNullable<Json>,
"updated_at": string,
"updated_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "logbooks"
        isOneToOne: true
        isSetofReturn: false
      } },
"revert_student_payment":
{ Args: { "note": string,"student_payment_id": string }; Returns: {
              "amount": number,
"created_at": string,
"created_by_id": string | null,
"due_date": string,
"hourly_rate": number,
"hours": number,
"id": string,
"invoice_number": string,
"paid_at": string | null,
"payment_method": Database["public"]['Enums']["enum_payment_method"] | null,
"payment_reference": string | null,
"proof_document_id": string | null,
"status": Database["public"]['Enums']["enum_payment_status"],
"status_history": NonNullable<Json>,
"student_course_id": string,
"updated_at": string,
"updated_by_id": string | null,
"verified_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "student_payments"
        isOneToOne: true
        isSetofReturn: false
      } },
"revert_tutor_payment":
{ Args: { "note": string,"tutor_payment_id": string }; Returns: {
              "amount": number,
"created_at": string,
"created_by_id": string | null,
"id": string,
"logbook_id": string,
"paid_at": string | null,
"paid_by_id": string | null,
"payment_method": Database["public"]['Enums']["enum_payment_method"] | null,
"payment_number": string,
"payment_reference": string | null,
"proof_document_id": string | null,
"status": Database["public"]['Enums']["enum_payment_status"],
"status_history": NonNullable<Json>,
"tutor_id": string,
"updated_at": string,
"updated_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "tutor_payments"
        isOneToOne: true
        isSetofReturn: false
      } },
"start_schedule":
{ Args: { "schedule_id": string }; Returns: {
              "cancellation_reason": Database["public"]['Enums']["enum_cancellation_reason"] | null,
"course_id": string,
"created_at": string,
"created_by_id": string | null,
"duration_hours": number | null,
"ends_at": string,
"finished_at": string | null,
"id": string,
"started_at": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["enum_schedule_status"],
"status_history": NonNullable<Json>,
"tutor_hourly_rate": number,
"tutor_id": string,
"updated_at": string,
"updated_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "schedules"
        isOneToOne: true
        isSetofReturn: false
      } },
"update_course":
{ Args: { "capacity": number,"course_id": string,"description"?: string,"is_active": boolean,"level": string,"mode": Database["public"]['Enums']["enum_course_mode"],"name": string,"note"?: string,"student_hourly_rate": number,"tutor_hourly_rate": number,"tutor_id": string }; Returns: {
              "capacity": number,
"created_at": string,
"created_by_id": string | null,
"description": string | null,
"id": string,
"is_active": boolean,
"level": string,
"mode": Database["public"]['Enums']["enum_course_mode"],
"name": string,
"student_hourly_rate": number,
"tutor_hourly_rate": number,
"tutor_id": string,
"updated_at": string,
"updated_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "courses"
        isOneToOne: true
        isSetofReturn: false
      } },
"update_logbook_status":
{ Args: { "logbook_id": string }; Returns: {
              "approved_at": string | null,
"approved_by_id": string | null,
"course_id": string,
"created_at": string,
"created_by_id": string | null,
"id": string,
"month": string,
"status": Database["public"]['Enums']["enum_logbook_status"],
"status_history": NonNullable<Json>,
"updated_at": string,
"updated_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "logbooks"
        isOneToOne: true
        isSetofReturn: false
      } },
"update_schedule":
{ Args: { "ends_at": string,"note"?: string,"schedule_id": string,"starts_at": string,"tutor_id"?: string }; Returns: {
              "cancellation_reason": Database["public"]['Enums']["enum_cancellation_reason"] | null,
"course_id": string,
"created_at": string,
"created_by_id": string | null,
"duration_hours": number | null,
"ends_at": string,
"finished_at": string | null,
"id": string,
"started_at": string | null,
"starts_at": string,
"status": Database["public"]['Enums']["enum_schedule_status"],
"status_history": NonNullable<Json>,
"tutor_hourly_rate": number,
"tutor_id": string,
"updated_at": string,
"updated_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "schedules"
        isOneToOne: true
        isSetofReturn: false
      } },
"upload_student_payment_proof":
{ Args: { "file_name": string,"mime_type": string,"size_bytes": number,"storage_path": string,"student_payment_id": string }; Returns: {
              "amount": number,
"created_at": string,
"created_by_id": string | null,
"due_date": string,
"hourly_rate": number,
"hours": number,
"id": string,
"invoice_number": string,
"paid_at": string | null,
"payment_method": Database["public"]['Enums']["enum_payment_method"] | null,
"payment_reference": string | null,
"proof_document_id": string | null,
"status": Database["public"]['Enums']["enum_payment_status"],
"status_history": NonNullable<Json>,
"student_course_id": string,
"updated_at": string,
"updated_by_id": string | null,
"verified_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "student_payments"
        isOneToOne: true
        isSetofReturn: false
      } },
"verify_student_payment":
{ Args: { "paid_at"?: string,"payment_method": Database["public"]['Enums']["enum_payment_method"],"payment_reference"?: string,"student_payment_id": string }; Returns: {
              "amount": number,
"created_at": string,
"created_by_id": string | null,
"due_date": string,
"hourly_rate": number,
"hours": number,
"id": string,
"invoice_number": string,
"paid_at": string | null,
"payment_method": Database["public"]['Enums']["enum_payment_method"] | null,
"payment_reference": string | null,
"proof_document_id": string | null,
"status": Database["public"]['Enums']["enum_payment_status"],
"status_history": NonNullable<Json>,
"student_course_id": string,
"updated_at": string,
"updated_by_id": string | null,
"verified_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "student_payments"
        isOneToOne: true
        isSetofReturn: false
      } },
"void_student_payment":
{ Args: { "note": string,"student_payment_id": string }; Returns: {
              "amount": number,
"created_at": string,
"created_by_id": string | null,
"due_date": string,
"hourly_rate": number,
"hours": number,
"id": string,
"invoice_number": string,
"paid_at": string | null,
"payment_method": Database["public"]['Enums']["enum_payment_method"] | null,
"payment_reference": string | null,
"proof_document_id": string | null,
"status": Database["public"]['Enums']["enum_payment_status"],
"status_history": NonNullable<Json>,
"student_course_id": string,
"updated_at": string,
"updated_by_id": string | null,
"verified_by_id": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "student_payments"
        isOneToOne: true
        isSetofReturn: false
      } }
          }
          Enums: {
            "enum_cancellation_reason": "tutor_unavailable"|"class_agreement"|"force_majeure"|"public_holiday"|"no_participants"|"other","enum_course_mode": "online"|"offline"|"hybrid","enum_document_type": "payment_proof"|"transfer_proof","enum_log_action": "create"|"update"|"delete","enum_logbook_status": "draft"|"submitted"|"revision"|"approved","enum_payment_method": "transfer"|"cash","enum_payment_status": "unpaid"|"pending_verification"|"paid"|"void","enum_schedule_status": "scheduled"|"ongoing"|"completed"|"cancelled","enum_student_course_status": "active"|"cancelled","enum_user_role": "admin"|"tutor"|"student"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
  "public": {
          Enums: {
            "enum_cancellation_reason": ["tutor_unavailable", "class_agreement", "force_majeure", "public_holiday", "no_participants", "other"],"enum_course_mode": ["online", "offline", "hybrid"],"enum_document_type": ["payment_proof", "transfer_proof"],"enum_log_action": ["create", "update", "delete"],"enum_logbook_status": ["draft", "submitted", "revision", "approved"],"enum_payment_method": ["transfer", "cash"],"enum_payment_status": ["unpaid", "pending_verification", "paid", "void"],"enum_schedule_status": ["scheduled", "ongoing", "completed", "cancelled"],"enum_student_course_status": ["active", "cancelled"],"enum_user_role": ["admin", "tutor", "student"]
          }
        }
} as const
