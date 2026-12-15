import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, refreshAfterChange } from "../../lib/api";
import type { StageKey } from "../../lib/stages";

export type Deal = {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  main_contact_id: number | null;
  main_contact_name: string | null;
  stage: StageKey;
  value: number;
  probability: number;
  expected: number;
  close_date: string;
  position: number;
  late: boolean;
  late_days: number;
  needs_organization: boolean;
  needs_contact: boolean;
  created_at: string;
  updated_at: string;
};

export type DealBody = {
  name: string;
  organization_id: number | null;
  main_contact_id: number | null;
  stage: StageKey;
  value: number | null;
  probability: number | null;
  close_date: string;
  probability_typed: boolean;
  close_date_typed: boolean;
};

export type DealImpact = { activities_deleted: number; activities_kept: number };

export function useDeals() {
  return useQuery({ queryKey: ["deals"], queryFn: () => api<Deal[]>("/api/deals") });
}

export function useDeal(id: number) {
  return useQuery({ queryKey: ["deals", id], queryFn: () => api<Deal>(`/api/deals/${id}`) });
}

export function useDealChanges() {
  const queryClient = useQueryClient();
  const refresh = () => refreshAfterChange(queryClient);
  return {
    save: useMutation({
      mutationFn: ({ id, body }: { id?: number; body: DealBody }) =>
        id ? api<Deal>(`/api/deals/${id}`, { method: "PUT", body }) : api<Deal>("/api/deals", { method: "POST", body }),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: number) => api<void>(`/api/deals/${id}`, { method: "DELETE" }),
      onSuccess: (_data, id) => refreshAfterChange(queryClient, { kind: "deals", id }),
    }),
  };
}

export function describeDealImpact(impact: DealImpact): string[] {
  const lines = [];
  const n = impact.activities_deleted;
  lines.push(
    n
      ? `${n} ${n === 1 ? "activity" : "activities"} on its timeline, including stage changes, will be deleted.`
      : "No activities will be deleted.",
  );
  if (impact.activities_kept) {
    const k = impact.activities_kept;
    lines.push(`${k} ${k === 1 ? "activity" : "activities"} also on a contact will stay on the contact.`);
  }
  return lines;
}
