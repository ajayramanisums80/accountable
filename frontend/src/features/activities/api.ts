import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, refreshAfterChange } from "../../lib/api";
import type { StageKey } from "../../lib/stages";

export type LoggedKind = "note" | "call" | "email";
export type ActivityKind = LoggedKind | "stage_change" | "became_customer";

export type Activity = {
  id: number;
  kind: ActivityKind;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  done: boolean;
  contact_id: number | null;
  contact_name: string | null;
  deal_id: number | null;
  deal_name: string | null;
  from_stage: StageKey | null;
  to_stage: StageKey | null;
  auto: boolean;
  created_at: string;
  updated_at: string;
};

export type ActivityFields = {
  kind: LoggedKind;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  done: boolean;
};

export type NewActivity = ActivityFields & { contact_id?: number | null; deal_id?: number | null };

export type TimelineOwner = { kind: "contacts" | "deals" | "organizations"; id: number };

export function useTimeline(owner: TimelineOwner) {
  return useQuery({
    queryKey: ["timeline", owner.kind, owner.id],
    queryFn: () => api<Activity[]>(`/api/${owner.kind}/${owner.id}/timeline`),
  });
}

// Every change refreshes all queries, so last activity, the dashboard and
// the timelines are current as soon as it's saved.
export function useActivityChanges() {
  const queryClient = useQueryClient();
  const refresh = () => refreshAfterChange(queryClient);
  return {
    log: useMutation({
      mutationFn: (body: NewActivity) => api<Activity>("/api/activities", { method: "POST", body }),
      onSuccess: refresh,
    }),
    edit: useMutation({
      mutationFn: ({ id, body }: { id: number; body: ActivityFields }) =>
        api<Activity>(`/api/activities/${id}`, { method: "PUT", body }),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: number) => api<void>(`/api/activities/${id}`, { method: "DELETE" }),
      onSuccess: refresh,
    }),
    setDone: useMutation({
      mutationFn: ({ id, done }: { id: number; done: boolean }) =>
        api<Activity>(`/api/activities/${id}/done`, { method: "PATCH", body: { done } }),
      onSuccess: refresh,
    }),
  };
}

export const KIND_NAMES: Record<ActivityKind, string> = {
  note: "Note",
  call: "Call",
  email: "Email",
  stage_change: "Stage change",
  became_customer: "Became a customer",
};
