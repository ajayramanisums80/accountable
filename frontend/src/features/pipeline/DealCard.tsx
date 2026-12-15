import { useNavigate } from "react-router";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { date, firstName, initials, money } from "../../lib/format";
import { stage as stageInfo } from "../../lib/stages";
import { FlagBadge, LateBadge } from "../../components/Badge";
import type { Deal } from "../deals/api";

// A card on the board: organization, name, value, probability bar, main
// contact and close date. Click or Enter opens the deal; drag or Space moves it.
export function DealCard({ deal }: { deal: Deal }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    data: { stage: deal.stage },
  });
  const style = { transform: CSS.Translate.toString(transform), transition };

  // A button, as dnd-kit's attributes also say: it opens the deal and picks
  // the card up.
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={isDragging ? "card card-placeholder" : "card"}
      data-testid="deal-card"
      data-deal-id={deal.id}
      aria-label={deal.name}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/deals/${deal.id}`)}
      onKeyDown={(event) => {
        listeners?.onKeyDown?.(event);
        if (event.key === "Enter" && !event.defaultPrevented) navigate(`/deals/${deal.id}`);
      }}
    >
      <DealCardBody deal={deal} />
    </div>
  );
}

// The card being dragged, drawn above the board.
export function DealCardOverlay({ deal }: { deal: Deal }) {
  return (
    <div className="card card-overlay">
      <DealCardBody deal={deal} />
    </div>
  );
}

function DealCardBody({ deal }: { deal: Deal }) {
  const s = stageInfo(deal.stage);
  return (
    <>
      <div className="card-org">{deal.organization_name ?? "No organization"}</div>
      <div className="card-name">{deal.name}</div>
      <div className="card-value">
        <span className="mono">{money(deal.value)}</span>
        {deal.late && <LateBadge days={deal.late_days} />}
      </div>
      {(deal.needs_organization || deal.needs_contact) && (
        <div className="card-flags">
          {deal.needs_organization && <FlagBadge>Needs organization</FlagBadge>}
          {deal.needs_contact && <FlagBadge>Needs contact</FlagBadge>}
        </div>
      )}
      <div className="meter" aria-label={`Probability ${deal.probability}%`}>
        <div style={{ width: `${deal.probability}%`, background: s.color }} />
      </div>
      <div className="card-foot">
        <span className="card-contact">
          {deal.main_contact_name ? (
            <>
              <span className="avatar" aria-hidden>
                {initials(deal.main_contact_name)}
              </span>
              {firstName(deal.main_contact_name)}
            </>
          ) : (
            <span className="muted">No contact</span>
          )}
        </span>
        <span className={deal.late ? "mono late-date" : "mono"}>{date(deal.close_date)}</span>
      </div>
    </>
  );
}
