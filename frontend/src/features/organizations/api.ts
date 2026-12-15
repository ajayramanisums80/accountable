import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, refreshAfterChange } from "../../lib/api";
import type { StageKey } from "../../lib/stages";
import type { ContactStatus } from "../../components/Badge";

export type Organization = {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type OrganizationRow = Organization & {
  contact_count: number;
  open_deal_count: number;
  open_pipeline: number;
  last_activity: string | null;
};

export type OrganizationPageData = Organization & {
  last_activity: string | null;
  figures: { contact_count: number; open_deal_count: number; open_pipeline: number; revenue_won: number };
  contacts: {
    id: number;
    name: string;
    email: string;
    job_title: string | null;
    status: ContactStatus;
    last_activity: string | null;
  }[];
  deals: {
    id: number;
    name: string;
    stage: StageKey;
    value: number;
    probability: number;
    close_date: string;
    main_contact_id: number | null;
    main_contact_name: string | null;
  }[];
};

export type OrganizationBody = { name: string; website: string | null; industry: string | null; notes: string | null };

export type OrganizationImpact = { contacts: number; deals: number };

export function useOrganizations() {
  return useQuery({ queryKey: ["organizations"], queryFn: () => api<OrganizationRow[]>("/api/organizations") });
}

export function useOrganization(id: number) {
  return useQuery({
    queryKey: ["organizations", id],
    queryFn: () => api<OrganizationPageData>(`/api/organizations/${id}`),
  });
}

export function useOrganizationChanges() {
  const queryClient = useQueryClient();
  const refresh = () => refreshAfterChange(queryClient);
  return {
    save: useMutation({
      mutationFn: ({ id, body }: { id?: number; body: OrganizationBody }) =>
        id
          ? api<Organization>(`/api/organizations/${id}`, { method: "PUT", body })
          : api<Organization>("/api/organizations", { method: "POST", body }),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: number) => api<void>(`/api/organizations/${id}`, { method: "DELETE" }),
      onSuccess: (_data, id) => refreshAfterChange(queryClient, { kind: "organizations", id }),
    }),
  };
}

export function websiteHref(website: string): string {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`;
}

export function describeOrganizationImpact(impact: OrganizationImpact): string[] {
  const lines: string[] = [];
  const contacts = `${impact.contacts} ${impact.contacts === 1 ? "contact" : "contacts"}`;
  const deals = `${impact.deals} ${impact.deals === 1 ? "deal" : "deals"}`;
  if (impact.contacts || impact.deals) {
    lines.push(`Its ${contacts} and ${deals} are kept, with no organization.`);
    lines.push('They show "Needs organization" until one is picked.');
  } else {
    lines.push("It has no contacts or deals.");
  }
  return lines;
}
