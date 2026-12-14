import { useState } from "react";
import { Plus } from "lucide-react";
import { longDate } from "../../lib/format";
import { DealForm } from "../deals/DealForm";
import { FollowUps } from "./FollowUps";
import { Funnel } from "./Funnel";
import { HeroPanel } from "./HeroPanel";
import { PipelineBand } from "./PipelineBand";
import { RecentActivity } from "./RecentActivity";
import { WonLostChart } from "./WonLostChart";
import { useDashboard } from "./api";
import { LoadError } from "../../components/LoadError";

export function DashboardPage() {
  const dashboard = useDashboard();
  const [adding, setAdding] = useState(false);
  const data = dashboard.data;

  return (
    <>
      <div className="page-head">
        <div className="page-title-row">
          <h1 className="page-title">Dashboard</h1>
          {data && (
            <span className="page-date" data-testid="today">
              {longDate(data.today)}
            </span>
          )}
        </div>
        <button type="button" className="btn" onClick={() => setAdding(true)}>
          <Plus size={16} aria-hidden />
          New deal
        </button>
      </div>

      <LoadError error={dashboard.error} />
      {data && (
        <div className="dashboard">
          <HeroPanel data={data} />
          <PipelineBand band={data.band} />
          <div className="row3">
            <Funnel funnel={data.funnel} />
            <WonLostChart data={data} />
            <FollowUps overdue={data.follow_ups.overdue} dueSoon={data.follow_ups.due_soon} today={data.today} />
          </div>
          <RecentActivity entries={data.recent} />
        </div>
      )}

      <DealForm open={adding} onOpenChange={setAdding} />
    </>
  );
}
