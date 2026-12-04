import type {
  Activity,
  ActivityInput,
  Contact,
  ContactDeleteResult,
  ContactDetail,
  ContactInput,
  DashboardData,
  Deal,
  DealDeleteResult,
  DealDetail,
  DealInput,
  DealStage,
  Organization,
  OrganizationDeleteResult,
  OrganizationDetail,
  OrganizationInput,
} from "./types";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const payload = await res.json();
      if (typeof payload?.detail === "string") {
        message = payload.detail;
      } else if (Array.isArray(payload?.detail) && payload.detail[0]?.msg) {
        message = payload.detail[0].msg;
      }
    } catch {
      // keep status fallback
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

function buildQuery(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== "") {
      sp.set(key, val);
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  dashboard: () => apiFetch<DashboardData>("/api/dashboard"),

  organizations: {
    list: (search?: string, signal?: AbortSignal) =>
      apiFetch<Organization[]>(`/api/organizations${buildQuery({ search })}`, {
        signal,
      }),
    get: (id: number, signal?: AbortSignal) =>
      apiFetch<OrganizationDetail>(`/api/organizations/${id}`, { signal }),
    create: (data: OrganizationInput) =>
      apiFetch<Organization>("/api/organizations", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (id: number, data: Partial<OrganizationInput>) =>
      apiFetch<Organization>(`/api/organizations/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    remove: (id: number) =>
      apiFetch<OrganizationDeleteResult>(`/api/organizations/${id}`, {
        method: "DELETE",
      }),
  },

  contacts: {
    list: (
      params?: { status?: string; search?: string },
      signal?: AbortSignal,
    ) =>
      apiFetch<Contact[]>(
        `/api/contacts${buildQuery({
          status: params?.status === "all" ? undefined : params?.status,
          search: params?.search,
        })}`,
        { signal },
      ),
    get: (id: number, signal?: AbortSignal) =>
      apiFetch<ContactDetail>(`/api/contacts/${id}`, { signal }),
    create: (data: ContactInput) =>
      apiFetch<Contact>("/api/contacts", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (id: number, data: Partial<ContactInput>) =>
      apiFetch<Contact>(`/api/contacts/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    remove: (id: number) =>
      apiFetch<ContactDeleteResult>(`/api/contacts/${id}`, {
        method: "DELETE",
      }),
  },

  deals: {
    list: (
      params?: { search?: string; stage?: string },
      signal?: AbortSignal,
    ) =>
      apiFetch<Deal[]>(
        `/api/deals${buildQuery({ search: params?.search, stage: params?.stage })}`,
        { signal },
      ),
    get: (id: number, signal?: AbortSignal) =>
      apiFetch<DealDetail>(`/api/deals/${id}`, { signal }),
    create: (data: DealInput) =>
      apiFetch<Deal>("/api/deals", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (id: number, data: Partial<DealInput>) =>
      apiFetch<Deal>(`/api/deals/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    move: (id: number, stage: DealStage, position: number) =>
      apiFetch<Deal>(`/api/deals/${id}/move`, {
        method: "POST",
        body: JSON.stringify({ stage, position }),
      }),
    remove: (id: number) =>
      apiFetch<DealDeleteResult>(`/api/deals/${id}`, {
        method: "DELETE",
      }),
  },

  activities: {
    create: (data: ActivityInput) =>
      apiFetch<Activity>("/api/activities", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    update: (id: number, data: Partial<ActivityInput>) =>
      apiFetch<Activity>(`/api/activities/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    remove: (id: number) =>
      apiFetch<{ deleted_id: number }>(`/api/activities/${id}`, {
        method: "DELETE",
      }),
  },
};
