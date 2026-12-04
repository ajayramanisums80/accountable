import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Plus } from "lucide-react";

import { api } from "../api";
import { DealModal } from "../components/FormModals";
import { Layout } from "../components/Layout";
import type { Contact, Deal, DealStage, Organization } from "../types";
import {
  CLOSED_STAGES,
  STAGE_META,
  STAGES,
  expectedRevenue,
  formatCurrency,
  formatPercent,
  formatShortDate,
  todayLocalISO,
} from "../utils";

function PipelineCard({
  deal,
  isOverlay = false,
}: {
  deal: Deal;
  isOverlay?: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: deal.id,
    data: { stage: deal.stage },
    disabled: isOverlay,
  });

  const style = isOverlay
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
      };

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      {...(isOverlay ? {} : attributes)}
      {...(isOverlay ? {} : listeners)}
      data-testid={`pipeline-card-${deal.id}`}
      data-deal-id={deal.id}
      className={`pcard${deal.is_overdue ? " overdue" : ""}${isDragging ? " dragging" : ""}${
        isOverlay ? " pcard-overlay" : ""
      }`}
    >
      <Link to={`/deals/${deal.id}`} className="pcard-title entity-link">
        {deal.name}
      </Link>

      <div className="pcard-org">{deal.organization_name || "Unassigned"}</div>

      <div className="pcard-bottom mono">
        <span className="pcard-val">{formatCurrency(deal.value)}</span>
        {deal.stage === "Won" ? (
          <span
            className="pill pill-sea mono"
            style={{ fontSize: 10.5, padding: "2px 7px" }}
          >
            {formatPercent(deal.probability)}
          </span>
        ) : (
          <span style={{ color: "var(--ink-muted)" }}>
            {formatPercent(deal.probability)}
          </span>
        )}
      </div>

      <div className="pcard-bottom mono">
        <span
          style={{
            fontSize: 10.5,
            color: deal.is_overdue ? "var(--ink)" : "var(--ink-subtle)",
            fontWeight: deal.is_overdue ? 500 : 400,
          }}
        >
          {formatShortDate(deal.close_date)}
        </span>
        {deal.is_overdue ? (
          <span
            className="pill pill-alert"
            style={{ fontSize: 10, padding: "2px 6px" }}
          >
            Overdue
          </span>
        ) : null}
      </div>
    </div>
  );
}

function StageColumn({
  stage,
  deals,
  canAdd,
  onAddDeal,
}: {
  stage: DealStage;
  deals: Deal[];
  canAdd: boolean;
  onAddDeal: (stage: DealStage) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `col-${stage}`,
    data: { stage },
  });

  const totalValue = deals.reduce((sum, d) => sum + d.value, 0);
  const expValue = deals.reduce(
    (sum, d) => sum + expectedRevenue(d.value, d.probability),
    0,
  );
  const isOpen = !CLOSED_STAGES.has(stage);

  return (
    <section
      ref={setNodeRef}
      data-testid={`pipeline-column-${stage}`}
      data-stage={stage}
      className={`track${isOver ? " drag-over" : ""}`}
      aria-label={`${stage} stage`}
    >
      <div>
        <div
          className="track-bar"
          style={{ background: STAGE_META[stage].color }}
        />
        <div className="track-top">
          <span className="track-name">
            {stage}{" "}
            <span
              className="mono"
              style={{ color: "var(--ink-muted)", fontWeight: 500 }}
            >
              {deals.length}
            </span>
          </span>
          <button
            type="button"
            className="track-add"
            disabled={!canAdd}
            aria-label={`Add deal to ${stage}`}
            title={
              canAdd
                ? `Add deal to ${stage}`
                : "Add an organization and contact first"
            }
            onClick={() => onAddDeal(stage)}
          >
            <Plus size={13} strokeWidth={2.5} />
          </button>
        </div>
        <div className="track-sum mono">
          <strong>{formatCurrency(totalValue)}</strong>
          <span>{isOpen ? `Exp. ${formatCurrency(expValue)}` : "Closed"}</span>
        </div>
      </div>

      <SortableContext
        items={deals.map((d) => d.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="track-cards">
          {deals.map((deal) => (
            <PipelineCard key={deal.id} deal={deal} />
          ))}
        </div>
      </SortableContext>
    </section>
  );
}

function applyOptimisticMove(
  current: Deal[],
  dealId: number,
  targetStage: DealStage,
  targetPosition: number,
): Deal[] {
  const moving = current.find((d) => d.id === dealId);
  if (!moving) return current;

  const oldStage = moving.stage;
  const stageChanged = oldStage !== targetStage;
  const today = todayLocalISO();

  const remainingOld = current
    .filter((d) => d.stage === oldStage && d.id !== dealId)
    .sort((a, b) => a.position - b.position || a.id - b.id);

  const nextCloseDate =
    stageChanged && CLOSED_STAGES.has(targetStage) ? today : moving.close_date;
  const nextProb = stageChanged
    ? STAGE_META[targetStage].defaultProbability
    : moving.probability;

  const updatedMoving: Deal = {
    ...moving,
    stage: targetStage,
    probability: nextProb,
    expected_revenue: expectedRevenue(moving.value, nextProb),
    close_date: nextCloseDate,
    is_overdue: !CLOSED_STAGES.has(targetStage) && nextCloseDate < today,
  };

  if (!stageChanged) {
    const clamped = Math.min(Math.max(targetPosition, 0), remainingOld.length);
    const reordered = [...remainingOld];
    reordered.splice(clamped, 0, updatedMoving);
    const posMap = new Map<number, Deal>();
    reordered.forEach((d, idx) => posMap.set(d.id, { ...d, position: idx }));
    return current.map((d) => posMap.get(d.id) ?? d);
  }

  const targetList = current
    .filter((d) => d.stage === targetStage && d.id !== dealId)
    .sort((a, b) => a.position - b.position || a.id - b.id);
  const clampedTarget = Math.min(
    Math.max(targetPosition, 0),
    targetList.length,
  );
  const nextTarget = [...targetList];
  nextTarget.splice(clampedTarget, 0, updatedMoving);

  const updates = new Map<number, Deal>();
  remainingOld.forEach((d, idx) => updates.set(d.id, { ...d, position: idx }));
  nextTarget.forEach((d, idx) => updates.set(d.id, { ...d, position: idx }));
  return current.map((d) => updates.get(d.id) ?? d);
}

export function PipelinePage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingStage, setAddingStage] = useState<DealStage | null>(null);
  const [activeDealId, setActiveDealId] = useState<number | null>(null);
  const moveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const moveSeqRef = useRef(0);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const load = useCallback(async (preserveError = false) => {
    try {
      const [dealList, orgList, contactList] = await Promise.all([
        api.deals.list(),
        api.organizations.list(),
        api.contacts.list(),
      ]);
      setDeals(dealList);
      setOrganizations(orgList);
      setContacts(contactList);
      if (!preserveError) {
        setError(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load pipeline.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      api.deals.list(),
      api.organizations.list(),
      api.contacts.list(),
    ])
      .then(([dealList, orgList, contactList]) => {
        if (!active) return;
        setDeals(dealList);
        setOrganizations(orgList);
        setContacts(contactList);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Could not load pipeline.",
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const grouped = useMemo(() => {
    const map: Record<DealStage, Deal[]> = {
      New: [],
      Qualified: [],
      Proposal: [],
      Negotiation: [],
      Won: [],
      Lost: [],
    };
    for (const deal of deals) {
      map[deal.stage].push(deal);
    }
    for (const stage of STAGES) {
      map[stage].sort((a, b) => a.position - b.position || a.id - b.id);
    }
    return map;
  }, [deals]);

  const boardMetrics = useMemo(() => {
    const openDeals = deals.filter((d) => !CLOSED_STAGES.has(d.stage));
    return {
      openPipelineValue: openDeals.reduce((sum, d) => sum + d.value, 0),
      expectedRevenue: openDeals.reduce(
        (sum, d) => sum + d.expected_revenue,
        0,
      ),
      openDealsCount: openDeals.length,
    };
  }, [deals]);

  const activeDeal =
    activeDealId !== null
      ? (deals.find((d) => d.id === activeDealId) ?? null)
      : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveDealId(Number(event.active.id));
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveDealId(null);
    const { active, over } = event;
    if (!over) return;

    const dealId = Number(active.id);
    const moving = deals.find((d) => d.id === dealId);
    if (!moving) return;

    const overIdStr = String(over.id);
    let targetStage: DealStage;
    let targetPosition: number;

    if (overIdStr.startsWith("col-")) {
      targetStage = overIdStr.slice(4) as DealStage;
      const colDeals = grouped[targetStage].filter((d) => d.id !== dealId);
      targetPosition = colDeals.length;
    } else {
      const overDeal = deals.find((d) => d.id === Number(over.id));
      if (!overDeal) return;
      targetStage = overDeal.stage;
      if (moving.stage === targetStage) {
        const colIds = grouped[targetStage].map((d) => d.id);
        const oldIdx = colIds.indexOf(dealId);
        const newIdx = colIds.indexOf(overDeal.id);
        if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return;
        targetPosition = newIdx;
      } else {
        const colIds = grouped[targetStage].map((d) => d.id);
        const overIdx = colIds.indexOf(overDeal.id);
        targetPosition = overIdx >= 0 ? overIdx : colIds.length;
      }
    }

    if (moving.stage === targetStage && moving.position === targetPosition) {
      return;
    }

    const seq = ++moveSeqRef.current;
    setDeals((curr) =>
      applyOptimisticMove(curr, dealId, targetStage, targetPosition),
    );
    setError(null);

    moveQueueRef.current = moveQueueRef.current
      .catch(() => {})
      .then(async () => {
        try {
          await api.deals.move(dealId, targetStage, targetPosition);
          if (moveSeqRef.current === seq) {
            await load(true);
          }
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Could not move deal.";
          await load(true);
          setError(msg);
        }
      });
    await moveQueueRef.current;
  }

  return (
    <Layout>
      <div className="page-head">
        <div>
          <h1 className="page-title">Pipeline</h1>
          <p className="page-subtitle">
            Drag cards across stages or reorder within a column
          </p>
        </div>
        <div className="board-totals" aria-label="Pipeline totals">
          <div className="bt-item">
            <span className="bt-label">Open pipeline</span>
            <span className="bt-val mono" data-testid="pipeline-open-value">
              {formatCurrency(boardMetrics.openPipelineValue)}
            </span>
          </div>
          <div className="bt-item">
            <span className="bt-label">Expected revenue</span>
            <span
              className="bt-val mono"
              data-testid="pipeline-expected-revenue"
            >
              {formatCurrency(boardMetrics.expectedRevenue)}
            </span>
          </div>
          <div className="bt-item">
            <span className="bt-label">Open deals</span>
            <span className="bt-val mono" data-testid="pipeline-open-count">
              {boardMetrics.openDealsCount}
            </span>
          </div>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      {loading ? (
        <div className="card">Loading pipeline...</div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveDealId(null)}
        >
          <div className="unified-board">
            {STAGES.map((stage) => (
              <StageColumn
                key={stage}
                stage={stage}
                deals={grouped[stage]}
                canAdd={organizations.length > 0 && contacts.length > 0}
                onAddDeal={(st) => setAddingStage(st)}
              />
            ))}
          </div>

          <DragOverlay>
            {activeDeal ? <PipelineCard deal={activeDeal} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      )}

      {addingStage ? (
        <DealModal
          defaultStage={addingStage}
          organizations={organizations}
          contacts={contacts}
          onClose={() => setAddingStage(null)}
          onSave={async (input) => {
            await api.deals.create(input);
            await load();
          }}
        />
      ) : null}
    </Layout>
  );
}
