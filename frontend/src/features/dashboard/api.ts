import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import type { StageKey } from "../../lib/stages";
import type { Activity } from "../activities/api";

export type StageFigure = { stage: StageKey; name: string; count: number; value: number };

export type Dashboard = {
  today: string;
  open_pipeline: { value: number; count: number };
  expected_revenue: number;
  won_this_month: number;
  won_last_month: number;
  overdue_count: number;
  revenue_by_month: { month: string; value: number }[];
  revenue_12_months: number;
  won_lost_by_month: { month: string; won: number; lost: number }[];
  won_count: number;
  lost_count: number;
  win_rate: number | null;
  band: StageFigure[];
  funnel: (StageFigure & { share: number | null })[];
  follow_ups: { overdue: Activity[]; due_soon: Activity[] };
  recent: Activity[];
};

export function useDashboard() {
  return useQuery({ queryKey: ["dashboard"], queryFn: () => api<Dashboard>("/api/dashboard") });
}

// Where an activity's link goes: its deal if it has one, otherwise its contact.
export function recordLink(entry: Pick<Activity, "deal_id" | "contact_id">): string | null {
  if (entry.deal_id) return `/deals/${entry.deal_id}`;
  if (entry.contact_id) return `/contacts/${entry.contact_id}`;
  return null;
}

export function aboutName(entry: Pick<Activity, "deal_name" | "contact_name">): string {
  return entry.deal_name ?? entry.contact_name ?? "";
}
