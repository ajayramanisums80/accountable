import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage, refreshAfterChange } from "../../lib/api";
import { isoDate } from "../../lib/format";
import type { StageKey } from "../../lib/stages";
import { toast } from "../../components/Toasts";
import type { Deal } from "../deals/api";
import { moveCard, type Board } from "./boardFigures";

export function usePipeline() {
  return useQuery({ queryKey: ["pipeline"], queryFn: () => api<Board>("/api/pipeline") });
}

type Move = { deal: Deal; stage: StageKey; index: number };
type MoveResult = { deal: Deal; contact_cleared: boolean };

// A drop shows straight away from the client's copy, then saves, then
// refreshes from the server. If the save fails, the card goes back.
export function useMoveDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ deal, stage, index }: Move) =>
      api<MoveResult>(`/api/deals/${deal.id}/move`, { method: "POST", body: { stage, index } }),
    onMutate: async ({ deal, stage, index }) => {
      await queryClient.cancelQueries({ queryKey: ["pipeline"] });
      const before = queryClient.getQueryData<Board>(["pipeline"]);
      if (before) queryClient.setQueryData(["pipeline"], moveCard(before, deal.id, stage, index, isoDate()));
      return { before };
    },
    onError: (err, { deal }, context) => {
      if (context?.before) queryClient.setQueryData(["pipeline"], context.before);
      toast(`${deal.name} wasn't moved. ${errorMessage(err)}`, "error", 6000);
    },
    onSuccess: (result) => {
      if (result.contact_cleared) {
        toast(
          `${result.deal.name} is open again, but its main contact no longer works at ${result.deal.organization_name}. Pick a new one.`,
          "info",
          7000,
        );
      }
    },
    onSettled: () => refreshAfterChange(queryClient),
  });
}
