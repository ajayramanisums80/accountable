import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";
import { api, isServerDown, subscribeServerDown } from "../lib/api";

export type Health = { status: string; today: string };

// Checks the server now and then, so the message shows (and goes) even when
// the page isn't making other requests.
export function useHealth() {
  return useQuery({
    queryKey: ["health"],
    queryFn: () => api<Health>("/api/health"),
    refetchInterval: 10_000,
    retry: false,
  });
}

export function ServerDownBanner() {
  useHealth();
  const down = useSyncExternalStore(subscribeServerDown, isServerDown);
  if (!down) return null;
  return (
    <div className="server-down" role="alert">
      <CircleAlert size={18} aria-hidden />
      Accountable's server isn't running. Start it with npm run dev, then refresh.
    </div>
  );
}
