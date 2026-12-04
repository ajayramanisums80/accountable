import argparse
import datetime as dt

import sqlalchemy as sa

from backend.app.db.engine import ensure_tables, get_engine
from backend.app.db.tables import activities, contacts, deals, organizations


def _shift_months(anchor: dt.date, months_delta: int, day: int = 15) -> str:
    """Return a local YYYY-MM-DD shifted by months_delta from anchor's month."""
    total_months = anchor.year * 12 + (anchor.month - 1) + months_delta
    year, month_idx = divmod(total_months, 12)
    month = month_idx + 1
    safe_day = min(day, 28)
    return dt.date(year, month, safe_day).isoformat()


def _now_iso(days_offset: int = 0, hour: int = 10, minute: int = 0) -> str:
    target_date = dt.date.today() + dt.timedelta(days=days_offset)
    return dt.datetime(
        target_date.year, target_date.month, target_date.day, hour, minute, 0
    ).isoformat(timespec="seconds")


def _insert_sample_data(conn: sa.Connection) -> dict[str, int]:
    today = dt.date.today()
    created_stamp = _now_iso(-120, 9, 0)

    org_rows = [
        {
            "name": "Northstar Manufacturing",
            "website": "https://northstar-mfg.example",
            "industry": "Manufacturing",
            "notes": "Multi-plant industrial automation buyer upgrading floor scheduling.",
        },
        {
            "name": "Harborline Logistics",
            "website": "https://harborline.example",
            "industry": "Logistics",
            "notes": "Regional freight carrier expanding dispatch software across three hubs.",
        },
        {
            "name": "Kestrel Cloud Ops",
            "website": "https://kestrelcloud.example",
            "industry": "SaaS",
            "notes": "Mid-market infrastructure platform consolidating vendor procurement.",
        },
        {
            "name": "Meadowbrook Health",
            "website": "https://meadowbrook.example",
            "industry": "Healthcare Ops",
            "notes": "Outpatient clinic group standardizing compliance workflows.",
        },
        {
            "name": "Alderwood Financial",
            "website": "https://alderwood.example",
            "industry": "Financial Services",
            "notes": "Regional advisory firm reviewing client onboarding tools.",
        },
        {
            "name": "Suncrest Energy",
            "website": "https://suncrest-energy.example",
            "industry": "Renewable Energy",
            "notes": "Commercial solar developer managing field service subcontractors.",
        },
        {
            "name": "Redbrick Retail Tech",
            "website": "https://redbrick.example",
            "industry": "Retail Tech",
            "notes": "Omnichannel POS provider seeking warehouse analytics.",
        },
        {
            "name": "Cornerstone Studio",
            "website": "https://cornerstone.example",
            "industry": "Architecture",
            "notes": "Commercial design practice rolling out project billing automation.",
        },
        {
            "name": "Boreal Biotech",
            "website": "https://boreal-bio.example",
            "industry": "Biotech",
            "notes": "Contract research lab tracking cold-chain inventory.",
        },
    ]

    org_ids: dict[str, int] = {}
    for org in org_rows:
        res = conn.execute(
            sa.insert(organizations).values(
                **org,
                created_at=created_stamp,
                updated_at=created_stamp,
            )
        )
        org_ids[org["name"]] = int(res.inserted_primary_key[0])

    contact_rows = [
        (
            "Elena Vance",
            "elena.vance@northstar-mfg.example",
            "+1-555-0101",
            "VP of Operations",
            "Northstar Manufacturing",
            "customer",
        ),
        (
            "Marcus Reed",
            "marcus.reed@northstar-mfg.example",
            "+1-555-0102",
            "Plant Controller",
            "Northstar Manufacturing",
            "qualified",
        ),
        (
            "Hannah Abbott",
            "hannah.abbott@harborline.example",
            "+1-555-0103",
            "Director of Dispatch",
            "Harborline Logistics",
            "customer",
        ),
        (
            "Devon Patel",
            "devon.patel@harborline.example",
            "+1-555-0104",
            "Fleet Systems Lead",
            "Harborline Logistics",
            "lead",
        ),
        (
            "Claire Sterling",
            "claire.sterling@kestrelcloud.example",
            "+1-555-0105",
            "Head of Procurement",
            "Kestrel Cloud Ops",
            "qualified",
        ),
        (
            "Owen Gallagher",
            "owen.gallagher@kestrelcloud.example",
            "+1-555-0106",
            "Platform Engineering Manager",
            "Kestrel Cloud Ops",
            "customer",
        ),
        (
            "Priya Nair",
            "priya.nair@meadowbrook.example",
            "+1-555-0107",
            "Chief Operating Officer",
            "Meadowbrook Health",
            "customer",
        ),
        (
            "Lucas Bennett",
            "lucas.bennett@meadowbrook.example",
            "+1-555-0108",
            "IT Director",
            "Meadowbrook Health",
            "qualified",
        ),
        (
            "Nora Lindqvist",
            "nora.lindqvist@alderwood.example",
            "+1-555-0109",
            "Managing Partner",
            "Alderwood Financial",
            "qualified",
        ),
        (
            "Caleb Foster",
            "caleb.foster@alderwood.example",
            "+1-555-0110",
            "Operations Analyst",
            "Alderwood Financial",
            "lead",
        ),
        (
            "Tessa Rivera",
            "tessa.rivera@suncrest-energy.example",
            "+1-555-0111",
            "VP Field Operations",
            "Suncrest Energy",
            "customer",
        ),
        (
            "Julian Cho",
            "julian.cho@suncrest-energy.example",
            "+1-555-0112",
            "Procurement Specialist",
            "Suncrest Energy",
            "lead",
        ),
        (
            "Maya Kowalski",
            "maya.kowalski@redbrick.example",
            "+1-555-0113",
            "Director of Product Ops",
            "Redbrick Retail Tech",
            "qualified",
        ),
        (
            "Simon Wright",
            "simon.wright@redbrick.example",
            "+1-555-0114",
            "Supply Chain Lead",
            "Redbrick Retail Tech",
            "lead",
        ),
        (
            "Audrey Chen",
            "audrey.chen@cornerstone.example",
            "+1-555-0115",
            "Finance Director",
            "Cornerstone Studio",
            "customer",
        ),
        (
            "Graham Holt",
            "graham.holt@cornerstone.example",
            "+1-555-0116",
            "Studio Partner",
            "Cornerstone Studio",
            "lead",
        ),
        (
            "Fiona Grant",
            "fiona.grant@boreal-bio.example",
            "+1-555-0117",
            "Lab Operations Lead",
            "Boreal Biotech",
            "qualified",
        ),
        (
            "Victor Alvarez",
            "victor.alvarez@boreal-bio.example",
            "+1-555-0118",
            "Quality Assurance Manager",
            "Boreal Biotech",
            "lead",
        ),
    ]

    contact_ids: dict[str, int] = {}
    for name, email, phone, job_title, org_name, status in contact_rows:
        res = conn.execute(
            sa.insert(contacts).values(
                name=name,
                email=email,
                phone=phone,
                job_title=job_title,
                organization_id=org_ids[org_name],
                status=status,
                created_at=created_stamp,
                updated_at=created_stamp,
            )
        )
        contact_ids[name] = int(res.inserted_primary_key[0])

    # 22 deals across all 6 stages:
    # - 10 open deals across New, Qualified, Proposal, Negotiation (including 2 overdue & 1 custom probability)
    # - 8 Won deals spread across the trailing 12 calendar months
    # - 4 Lost deals spread across recent months
    deal_specs = [
        # New (3)
        (
            "Boreal Cold-Chain Tracker",
            "Boreal Biotech",
            "Fiona Grant",
            "New",
            32000,
            10,
            (today + dt.timedelta(days=52)).isoformat(),
        ),
        (
            "Harborline Driver Portal",
            "Harborline Logistics",
            "Devon Patel",
            "New",
            28000,
            10,
            (today + dt.timedelta(days=40)).isoformat(),
        ),
        (
            "Alderwood Client Audit Intake",
            "Alderwood Financial",
            "Caleb Foster",
            "New",
            26000,
            10,
            (today - dt.timedelta(days=4)).isoformat(),
        ),  # overdue
        # Qualified (3)
        (
            "Suncrest Field Tablet Sync",
            "Suncrest Energy",
            "Julian Cho",
            "Qualified",
            45000,
            25,
            (today + dt.timedelta(days=34)).isoformat(),
        ),
        (
            "Redbrick Store Telemetry",
            "Redbrick Retail Tech",
            "Maya Kowalski",
            "Qualified",
            58000,
            25,
            (today + dt.timedelta(days=65)).isoformat(),
        ),
        (
            "Cornerstone Resource Planner",
            "Cornerstone Studio",
            "Graham Holt",
            "Qualified",
            49000,
            25,
            (today + dt.timedelta(days=28)).isoformat(),
        ),
        # Proposal (3) - first has manual probability 65%
        (
            "Kestrel Vendor Suite Rollout",
            "Kestrel Cloud Ops",
            "Claire Sterling",
            "Proposal",
            64000,
            65,
            (today + dt.timedelta(days=22)).isoformat(),
        ),
        (
            "Meadowbrook Clinic Expansion",
            "Meadowbrook Health",
            "Lucas Bennett",
            "Proposal",
            42000,
            50,
            (today - dt.timedelta(days=6)).isoformat(),
        ),  # overdue
        (
            "Northstar Shift Optimizer",
            "Northstar Manufacturing",
            "Marcus Reed",
            "Proposal",
            46000,
            50,
            (today + dt.timedelta(days=19)).isoformat(),
        ),
        # Negotiation (3)
        (
            "Harborline East Hub License",
            "Harborline Logistics",
            "Hannah Abbott",
            "Negotiation",
            78000,
            75,
            (today + dt.timedelta(days=12)).isoformat(),
        ),
        (
            "Alderwood Advisory Workspace",
            "Alderwood Financial",
            "Nora Lindqvist",
            "Negotiation",
            54000,
            75,
            (today + dt.timedelta(days=16)).isoformat(),
        ),
        (
            "Suncrest Subcontractor Billing",
            "Suncrest Energy",
            "Tessa Rivera",
            "Negotiation",
            38000,
            75,
            (today - dt.timedelta(days=2)).isoformat(),
        ),  # overdue
        # Won (8 across trailing 12 calendar months)
        (
            "Northstar Line A Deployment",
            "Northstar Manufacturing",
            "Elena Vance",
            "Won",
            84000,
            100,
            _shift_months(today, 0, 2),
        ),
        (
            "Kestrel Core Annual Renewal",
            "Kestrel Cloud Ops",
            "Owen Gallagher",
            "Won",
            62000,
            100,
            _shift_months(today, -1, 18),
        ),
        (
            "Meadowbrook Compliance Pack",
            "Meadowbrook Health",
            "Priya Nair",
            "Won",
            74000,
            100,
            _shift_months(today, -2, 14),
        ),
        (
            "Harborline Midwest Fleet",
            "Harborline Logistics",
            "Hannah Abbott",
            "Won",
            91000,
            100,
            _shift_months(today, -4, 9),
        ),
        (
            "Cornerstone Billing Rollout",
            "Cornerstone Studio",
            "Audrey Chen",
            "Won",
            48000,
            100,
            _shift_months(today, -5, 22),
        ),
        (
            "Suncrest Grid Operations",
            "Suncrest Energy",
            "Tessa Rivera",
            "Won",
            68000,
            100,
            _shift_months(today, -7, 11),
        ),
        (
            "Northstar Plant Telemetry",
            "Northstar Manufacturing",
            "Elena Vance",
            "Won",
            55000,
            100,
            _shift_months(today, -9, 17),
        ),
        (
            "Meadowbrook Intake Pilot",
            "Meadowbrook Health",
            "Priya Nair",
            "Won",
            39000,
            100,
            _shift_months(today, -11, 20),
        ),
        # Lost (2)
        (
            "Redbrick Warehouse Legacy Sync",
            "Redbrick Retail Tech",
            "Simon Wright",
            "Lost",
            44000,
            0,
            _shift_months(today, -1, 10),
        ),
        (
            "Boreal QA Document Vault",
            "Boreal Biotech",
            "Victor Alvarez",
            "Lost",
            36000,
            0,
            _shift_months(today, -3, 19),
        ),
    ]

    stage_positions: dict[str, int] = {}
    deal_ids: dict[str, int] = {}
    for name, org_name, contact_name, stage, value, probability, close_date in deal_specs:
        pos = stage_positions.get(stage, 0)
        stage_positions[stage] = pos + 1
        res = conn.execute(
            sa.insert(deals).values(
                name=name,
                organization_id=org_ids[org_name],
                main_contact_id=contact_ids[contact_name],
                stage=stage,
                value=value,
                probability=probability,
                close_date=close_date,
                position=pos,
                created_at=created_stamp,
                updated_at=created_stamp,
            )
        )
        deal_ids[name] = int(res.inserted_primary_key[0])

    # 32 activities across manual notes/calls/emails and historical stage_change entries
    activity_rows = [
        # Overdue follow-ups (3)
        (
            "call",
            "Hannah Abbott",
            "Harborline East Hub License",
            "Review security addendum redlines with legal counsel",
            _now_iso(-5, 11, 15),
            (today - dt.timedelta(days=3)).isoformat(),
            False,
            False,
        ),
        (
            "email",
            "Lucas Bennett",
            "Meadowbrook Clinic Expansion",
            "Send revised implementation schedule for six clinics",
            _now_iso(-4, 15, 30),
            (today - dt.timedelta(days=2)).isoformat(),
            False,
            False,
        ),
        (
            "call",
            "Nora Lindqvist",
            None,
            "Confirm partner sign-off timeline on advisory workspace",
            _now_iso(-3, 9, 45),
            (today - dt.timedelta(days=1)).isoformat(),
            False,
            False,
        ),
        # Due today / upcoming follow-ups (5)
        (
            "email",
            "Claire Sterling",
            "Kestrel Vendor Suite Rollout",
            "Share SOC 2 attestation package and pricing breakdown",
            _now_iso(-2, 14, 0),
            today.isoformat(),
            False,
            False,
        ),
        (
            "call",
            "Tessa Rivera",
            "Suncrest Subcontractor Billing",
            "Walk through monthly invoicing export with finance lead",
            _now_iso(-2, 16, 20),
            (today + dt.timedelta(days=2)).isoformat(),
            False,
            False,
        ),
        (
            "note",
            "Fiona Grant",
            "Boreal Cold-Chain Tracker",
            "Lab requires offline sensor sync for basement cold rooms",
            _now_iso(-1, 10, 10),
            (today + dt.timedelta(days=4)).isoformat(),
            False,
            False,
        ),
        (
            "email",
            "Marcus Reed",
            "Northstar Shift Optimizer",
            "Follow up on plant floor API credentials",
            _now_iso(-1, 13, 45),
            (today + dt.timedelta(days=5)).isoformat(),
            False,
            False,
        ),
        (
            "call",
            "Maya Kowalski",
            None,
            "Schedule technical discovery session with retail POS engineers",
            _now_iso(0, 8, 30),
            (today + dt.timedelta(days=7)).isoformat(),
            False,
            False,
        ),
        # Completed follow-ups & general manual activities (14)
        (
            "call",
            "Elena Vance",
            "Northstar Line A Deployment",
            "Signed annual order form and kicked off onboarding",
            _now_iso(-6, 11, 0),
            (today - dt.timedelta(days=4)).isoformat(),
            True,
            False,
        ),
        (
            "email",
            "Owen Gallagher",
            "Kestrel Core Annual Renewal",
            "Delivered signed MSA counter-copy",
            _now_iso(-8, 15, 0),
            (today - dt.timedelta(days=6)).isoformat(),
            True,
            False,
        ),
        (
            "note",
            "Devon Patel",
            "Harborline Driver Portal",
            "Dispatch team wants mobile check-in under 3 taps",
            _now_iso(-7, 9, 20),
            None,
            False,
            False,
        ),
        (
            "call",
            "Caleb Foster",
            "Alderwood Client Audit Intake",
            "Discussed legacy spreadsheet migration scope",
            _now_iso(-9, 14, 15),
            None,
            False,
            False,
        ),
        (
            "email",
            "Julian Cho",
            "Suncrest Field Tablet Sync",
            "Sent hardware compatibility matrix for rugged tablets",
            _now_iso(-10, 16, 0),
            None,
            False,
            False,
        ),
        (
            "note",
            "Graham Holt",
            "Cornerstone Resource Planner",
            "Partners want utilization reports grouped by studio",
            _now_iso(-11, 10, 40),
            None,
            False,
            False,
        ),
        (
            "call",
            "Priya Nair",
            "Meadowbrook Compliance Pack",
            "Quarterly business review completed with zero blockers",
            _now_iso(-12, 11, 30),
            None,
            False,
            False,
        ),
        (
            "email",
            "Audrey Chen",
            "Cornerstone Billing Rollout",
            "Confirmed invoice template formatting for Q4",
            _now_iso(-14, 15, 10),
            None,
            False,
            False,
        ),
        (
            "note",
            "Simon Wright",
            "Redbrick Warehouse Legacy Sync",
            "Prospect postponed migration until next fiscal year",
            _now_iso(-16, 9, 50),
            None,
            False,
            False,
        ),
        (
            "call",
            "Victor Alvarez",
            "Boreal QA Document Vault",
            "Budget reallocated to lab equipment purchase",
            _now_iso(-18, 13, 0),
            None,
            False,
            False,
        ),
        (
            "email",
            "Elena Vance",
            None,
            "Introduced customer success manager for Line A expansion",
            _now_iso(-20, 10, 0),
            None,
            False,
            False,
        ),
        (
            "note",
            "Hannah Abbott",
            None,
            "Requested multi-depot reporting demo next quarter",
            _now_iso(-22, 16, 45),
            None,
            False,
            False,
        ),
        (
            "call",
            "Claire Sterling",
            None,
            "Initial procurement qualification call",
            _now_iso(-24, 11, 0),
            None,
            False,
            False,
        ),
        (
            "email",
            "Fiona Grant",
            None,
            "Shared product overview deck prior to technical review",
            _now_iso(-26, 9, 15),
            None,
            False,
            False,
        ),
        # Historical system stage_change entries (10)
        (
            "stage_change",
            None,
            "Harborline East Hub License",
            "Moved from Proposal to Negotiation",
            _now_iso(-5, 16, 0),
            None,
            False,
            True,
        ),
        (
            "stage_change",
            None,
            "Alderwood Advisory Workspace",
            "Moved from Proposal to Negotiation",
            _now_iso(-6, 12, 30),
            None,
            False,
            True,
        ),
        (
            "stage_change",
            None,
            "Suncrest Subcontractor Billing",
            "Moved from Proposal to Negotiation",
            _now_iso(-7, 15, 0),
            None,
            False,
            True,
        ),
        (
            "stage_change",
            None,
            "Kestrel Vendor Suite Rollout",
            "Moved from Qualified to Proposal",
            _now_iso(-9, 10, 0),
            None,
            False,
            True,
        ),
        (
            "stage_change",
            None,
            "Meadowbrook Clinic Expansion",
            "Moved from Qualified to Proposal",
            _now_iso(-10, 11, 45),
            None,
            False,
            True,
        ),
        (
            "stage_change",
            None,
            "Northstar Shift Optimizer",
            "Moved from Qualified to Proposal",
            _now_iso(-11, 14, 20),
            None,
            False,
            True,
        ),
        (
            "stage_change",
            None,
            "Northstar Line A Deployment",
            "Moved from Negotiation to Won",
            _now_iso(-6, 17, 10),
            None,
            False,
            True,
        ),
        (
            "stage_change",
            None,
            "Kestrel Core Annual Renewal",
            "Moved from Negotiation to Won",
            _now_iso(-19, 15, 45),
            None,
            False,
            True,
        ),
        (
            "stage_change",
            None,
            "Redbrick Warehouse Legacy Sync",
            "Moved from Proposal to Lost",
            _now_iso(-16, 12, 0),
            None,
            False,
            True,
        ),
        (
            "stage_change",
            None,
            "Boreal QA Document Vault",
            "Moved from Qualified to Lost",
            _now_iso(-18, 16, 15),
            None,
            False,
            True,
        ),
    ]

    for (
        kind,
        contact_name,
        deal_name,
        description,
        occurred_at,
        follow_up_date,
        follow_up_done,
        is_system,
    ) in activity_rows:
        conn.execute(
            sa.insert(activities).values(
                kind=kind,
                contact_id=contact_ids[contact_name] if contact_name else None,
                deal_id=deal_ids[deal_name] if deal_name else None,
                description=description,
                occurred_at=occurred_at,
                follow_up_date=follow_up_date,
                follow_up_done=follow_up_done,
                is_system=is_system,
                created_at=occurred_at,
                updated_at=occurred_at,
            )
        )

    return {
        "organizations": len(org_rows),
        "contacts": len(contact_rows),
        "deals": len(deal_specs),
        "activities": len(activity_rows),
    }


def seed_if_empty(engine: sa.Engine) -> bool:
    """Populate the database with sample data if all core tables are empty."""
    with engine.begin() as conn:
        org_count = conn.execute(sa.select(sa.func.count()).select_from(organizations)).scalar_one()
        contact_count = conn.execute(sa.select(sa.func.count()).select_from(contacts)).scalar_one()
        deal_count = conn.execute(sa.select(sa.func.count()).select_from(deals)).scalar_one()
        if org_count == 0 and contact_count == 0 and deal_count == 0:
            _insert_sample_data(conn)
            return True
    return False


def reset_and_seed(engine: sa.Engine) -> dict[str, int]:
    """Wipe all tables and insert the generic B2B sample dataset."""
    ensure_tables(engine)
    with engine.begin() as conn:
        conn.execute(sa.delete(activities))
        conn.execute(sa.delete(deals))
        conn.execute(sa.delete(contacts))
        conn.execute(sa.delete(organizations))
        return _insert_sample_data(conn)


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed the Accountable SQLite database.")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Wipe existing rows before inserting sample data.",
    )
    args = parser.parse_args()

    engine = get_engine()
    ensure_tables(engine)
    if args.reset:
        counts = reset_and_seed(engine)
        print(f"Reset and seeded database: {counts}")
    else:
        seeded = seed_if_empty(engine)
        print("Seeded empty database." if seeded else "Database already populated; skipped seed.")


if __name__ == "__main__":
    main()
