export type ContactStatus = "lead" | "qualified" | "customer";
export type DealStage =
  "New" | "Qualified" | "Proposal" | "Negotiation" | "Won" | "Lost";
export type ManualActivityKind = "note" | "call" | "email";
export type ActivityKind = ManualActivityKind | "stage_change";

export interface Organization {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contacts_count: number;
  deals_count: number;
  open_deals_count: number;
  open_deals_value: number;
  created_at: string;
  updated_at: string;
}

export interface OrganizationInput {
  name: string;
  website?: string | null;
  industry?: string | null;
  notes?: string | null;
}

export interface OrganizationDeleteResult {
  deleted_id: number;
  unlinked_contacts: number;
  unlinked_deals: number;
}

export interface Contact {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: ContactStatus;
  deals_count: number;
  activities_count: number;
  created_at: string;
  updated_at: string;
}

export interface ContactInput {
  name: string;
  email: string;
  phone?: string | null;
  job_title?: string | null;
  organization_id: number;
  status: ContactStatus;
}

export interface ContactDeleteResult {
  deleted_id: number;
  deleted_activities: number;
  unlinked_deals: number;
}

export interface Deal {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  main_contact_id: number | null;
  main_contact_name: string | null;
  stage: DealStage;
  value: number;
  probability: number;
  expected_revenue: number;
  close_date: string;
  is_overdue: boolean;
  position: number;
  activities_count: number;
  created_at: string;
  updated_at: string;
}

export interface DealInput {
  name: string;
  organization_id: number;
  main_contact_id: number;
  stage: DealStage;
  value: number;
  probability?: number;
  close_date: string;
}

export interface DealDeleteResult {
  deleted_id: number;
  deleted_activities: number;
}

export interface Activity {
  id: number;
  kind: ActivityKind;
  contact_id: number | null;
  contact_name: string | null;
  deal_id: number | null;
  deal_name: string | null;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  follow_up_done: boolean;
  is_follow_up_overdue: boolean;
  is_system: boolean;
  source_label: string | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityInput {
  kind: ManualActivityKind;
  contact_id?: number | null;
  deal_id?: number | null;
  description: string;
  occurred_at: string;
  follow_up_date?: string | null;
  follow_up_done?: boolean;
}

export interface OrganizationDetail {
  organization: Organization;
  contacts: Contact[];
  deals: Deal[];
  timeline: Activity[];
}

export interface ContactDetail {
  contact: Contact;
  organization: Organization | null;
  deals: Deal[];
  timeline: Activity[];
}

export interface DealDetail {
  deal: Deal;
  organization: Organization | null;
  main_contact: Contact | null;
  timeline: Activity[];
}

export interface DashboardMonthlyWon {
  month: string;
  label: string;
  revenue_won: number;
  deals_won: number;
}

export interface DashboardStageSummary {
  stage: DealStage;
  count: number;
  value: number;
}

export interface DashboardKpis {
  open_pipeline_value: number;
  open_deals_count: number;
  expected_revenue: number;
  won_last_12_months_value: number;
  won_last_12_months_count: number;
  open_follow_ups_count: number;
  overdue_follow_ups_count: number;
}

export interface DashboardData {
  today: string;
  kpis: DashboardKpis;
  stage_funnel: DashboardStageSummary[];
  monthly_won: DashboardMonthlyWon[];
  open_follow_ups: Activity[];
  recent_activity: Activity[];
}
