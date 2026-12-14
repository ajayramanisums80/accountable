import { useState } from "react";
import { Plus } from "lucide-react";
import type { StageKey } from "../../lib/stages";
import { DealForm } from "../deals/DealForm";
import { Board } from "./Board";
import { SummaryStrip } from "./SummaryStrip";
import { useMoveDeal, usePipeline } from "./api";
import { LoadError } from "../../components/LoadError";

export function PipelinePage() {
  const pipeline = usePipeline();
  const move = useMoveDeal();
  // The stage a new deal is added at, or null when the form is closed.
  const [adding, setAdding] = useState<StageKey | null>(null);

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Pipeline</h1>
        <button type="button" className="btn" onClick={() => setAdding("new")}>
          <Plus size={16} aria-hidden />
          New deal
        </button>
      </div>

      <LoadError error={pipeline.error} />
      {pipeline.data && (
        <>
          <SummaryStrip board={pipeline.data} />
          <Board
            board={pipeline.data}
            onMove={(deal, stage, index) => move.mutate({ deal, stage, index })}
            onAdd={setAdding}
          />
        </>
      )}

      <DealForm
        open={adding !== null}
        onOpenChange={(open) => !open && setAdding(null)}
        initial={{ stage: adding ?? "new" }}
      />
    </>
  );
}
