import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, refreshAfterChange } from "../../lib/api";
import type { StageKey } from "../../lib/stages";
import type { ContactStatus } from "../../components/Badge";

export const STATUSES: { key: ContactStatus; name: string }[] = [
  { key: "lead", name: "Lead" },
  { key: "qualified", name: "Qualified" },
  { key: "customer", name: "Customer" },
];

export type Contact = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: ContactStatus;
  last_activity: string | null;
  created_at: string;
  updated_at: string;
};

export type ContactPageData = Contact & {
  deals: {
    id: number;
    name: string;
    stage: StageKey;
    value: number;
    probability: number;
    close_date: string;
    organization_id: number | null;
    organization_name: string | null;
  }[];
};

export type ContactBody = {
  name: string;
  email: string;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  status: ContactStatus;
  confirm_move?: boolean;
};

export type ContactImpact = { activities_deleted: number; activities_kept: number; deals_unlinked: number };

export type MoveDeal = { id: number; name: string; stage: StageKey; value: number };

export function useContacts() {
  return useQuery({ queryKey: ["contacts"], queryFn: () => api<Contact[]>("/api/contacts") });
}

export function useContact(id: number) {
  return useQuery({ queryKey: ["contacts", id], queryFn: () => api<ContactPageData>(`/api/contacts/${id}`) });
}

export function useContactChanges() {
  const queryClient = useQueryClient();
  const refresh = () => refreshAfterChange(queryClient);
  return {
    save: useMutation({
      mutationFn: ({ id, body }: { id?: number; body: ContactBody }) =>
        id
          ? api<Contact>(`/api/contacts/${id}`, { method: "PUT", body })
          : api<Contact>("/api/contacts", { method: "POST", body }),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: number) => api<void>(`/api/contacts/${id}`, { method: "DELETE" }),
      onSuccess: (_data, id) => refreshAfterChange(queryClient, { kind: "contacts", id }),
    }),
  };
}

function count(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

export function describeContactImpact(impact: ContactImpact): string[] {
  const lines = [];
  lines.push(
    impact.activities_deleted
      ? `${count(impact.activities_deleted, "activity", "activities")} on their timeline will be deleted.`
      : "No activities will be deleted.",
  );
  if (impact.activities_kept) {
    lines.push(`${count(impact.activities_kept, "activity", "activities")} also on a deal will stay on the deal.`);
  }
  if (impact.deals_unlinked) {
    lines.push(
      `They'll be cleared as main contact on ${count(impact.deals_unlinked, "deal", "deals")}, which will show "Needs contact".`,
    );
  }
  return lines;
}
