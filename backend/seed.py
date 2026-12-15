"""The sample data: about 15 organizations, 40 contacts, 40 deals and 100 logged activities.

Every date is relative to the day it runs. Each deal's history is replayed
through the deal rules with the clock set back to each step, so the stage
entries, close dates, probabilities and new customers come from the same rules
as the app. Run with `npm run seed`, which replaces all data.
"""

import random
from datetime import datetime, time, timedelta

import sqlalchemy as sa
from sqlalchemy.engine import Connection

from backend import clock, config, db, deals
from backend.sample_data import (
    CALL_TEXTS,
    EMAIL_TEXTS,
    FOLLOW_UPS,
    LOST_DEALS,
    NOTE_TEXTS,
    OPEN_DEALS,
    ORGANIZATIONS,
    PEOPLE,
    WON_DEALS,
)

RANDOM_SEED = 2026
OPEN_PATH = ["new", "qualified", "proposal", "negotiation"]
TEXTS = {"note": NOTE_TEXTS, "call": CALL_TEXTS, "email": EMAIL_TEXTS}


class _Builder:
    def __init__(self, conn: Connection, now: datetime):
        self.conn = conn
        self.now = now
        self.today = now.date()
        # Picks the made-up sample data, seeded so it's the same every time. It
        # makes no secrets, so S311 doesn't apply here (security exception SEXC-01).
        self.rng = random.Random(RANDOM_SEED)  # noqa: S311
        self.org_ids: list[int] = []
        self.contacts: dict[str, dict] = {}
        self.deals: dict[str, dict] = {}

    def at(self, days_ago: int, hour: int | None = None) -> datetime:
        """A moment during working hours, `days_ago` days back, never later than now."""
        hour = hour if hour is not None else self.rng.randint(9, 16)
        minute = self.rng.choice([0, 5, 10, 15, 20, 30, 35, 40, 45, 50])
        moment = datetime.combine(self.today - timedelta(days=days_ago), time(hour, minute))
        return min(moment, self.now)

    def between(self, start: datetime, end: datetime) -> datetime:
        """A moment during working hours between start and end, never later than now."""
        day = (start + (end - start) * self.rng.random()).date()
        moment = datetime.combine(day, time(self.rng.randint(9, 16), self.rng.choice([0, 10, 15, 20, 30, 40, 45, 50])))
        return min(max(moment, start), end, self.now)

    def organizations(self) -> None:
        for i, (name, website, industry, notes) in enumerate(ORGANIZATIONS):
            created = self.at(420 - i * 5)
            result = self.conn.execute(
                sa.insert(db.organizations)
                .values(
                    name=name, website=website, industry=industry, notes=notes, created_at=created, updated_at=created
                )
                .returning(db.organizations.c.id)
            )
            self.org_ids.append(result.scalar_one())

    def people(self) -> None:
        # Contacts leading deals that got to Proposal or Negotiation start as Qualified;
        # winning a deal makes a contact a Customer through the deal rules.
        qualified = {contact for _, contact, _, stage, *_ in OPEN_DEALS if stage in ("proposal", "negotiation")}
        for i, (name, title, org_index, phone) in enumerate(PEOPLE):
            domain = ORGANIZATIONS[org_index][1].removeprefix("https://")
            email = name.lower().replace("'", "").replace(" ", ".") + "@" + domain
            created = self.at(400 - i * 3)
            status = "qualified" if name in qualified else "lead"
            result = self.conn.execute(
                sa.insert(db.contacts)
                .values(
                    name=name,
                    email=email,
                    email_lower=email.lower(),
                    phone=phone,
                    job_title=title,
                    organization_id=self.org_ids[org_index],
                    status=status,
                    created_at=created,
                    updated_at=created,
                )
                .returning(db.contacts.c.id)
            )
            self.contacts[name] = {"id": result.scalar_one(), "org": self.org_ids[org_index]}

    def replay(
        self, name: str, contact: str, value: int, path: list[str], start: datetime, end: datetime, close_date
    ) -> None:
        """Add the deal at New when it started, then move it through `path` up to `end`."""
        person = self.contacts[contact]
        clock.set_clock(start)
        data = deals.DealIn(
            name=name,
            organization_id=person["org"],
            main_contact_id=person["id"],
            stage="new",
            value=value,
            close_date=close_date,
            close_date_typed=True,
        )
        deal = deals.create(self.conn, data)
        steps = len(path) - 1
        for i, stage in enumerate(path[1:], start=1):
            moment = (start + (end - start) * i / steps).replace(second=0, microsecond=0)
            clock.set_clock(min(moment, self.now))
            deals.move(self.conn, deal["id"], stage, 0)
        self.deals[name] = {"id": deal["id"], "contact": person["id"], "start": start, "end": end}

    def all_deals(self) -> None:
        # Closed deals first, oldest first, so the board's columns read newest on top.
        # A won deal went through every open stage; a lost one up to the stage it was lost from.
        won = [(row, [*OPEN_PATH, "won"]) for row in WON_DEALS]
        lost = [(row[:5], [*OPEN_PATH[: OPEN_PATH.index(row[5]) + 1], "lost"]) for row in LOST_DEALS]
        for (name, contact, value, closed_ago, days_open), path in sorted(won + lost, key=lambda item: -item[0][3]):
            start = self.at(closed_ago + days_open)
            end = self.at(closed_ago)
            self.replay(name, contact, value, path, start, end, end.date())

        for name, contact, value, stage, close_in, created_ago in sorted(OPEN_DEALS, key=lambda row: -row[5]):
            path = OPEN_PATH[: OPEN_PATH.index(stage) + 1]
            start = self.at(created_ago)
            end = self.at(max(1, created_ago // 5))
            self.replay(name, contact, value, path, start, end, self.today + timedelta(days=close_in))

        # Biggest deals at the top of each open column, as someone would drag them,
        # and as the chosen mockup shows. Moving within a column logs nothing.
        d = db.deals
        for stage in db.OPEN_STAGES:
            ids = self.conn.execute(
                sa.select(d.c.id).where(d.c.stage == stage).order_by(d.c.value.desc(), d.c.id)
            ).scalars()
            for index, deal_id in enumerate(list(ids)):
                deals.move(self.conn, deal_id, stage, index)

    def activity(
        self,
        *,
        kind: str,
        description: str,
        occurred_at: datetime,
        contact_id,
        deal_id,
        follow_up_date=None,
        done: bool = False,
    ) -> None:
        self.conn.execute(
            sa.insert(db.activities).values(
                kind=kind,
                description=description,
                occurred_at=occurred_at,
                follow_up_date=follow_up_date,
                done=done,
                contact_id=contact_id,
                deal_id=deal_id,
                created_at=occurred_at,
                updated_at=occurred_at,
            )
        )

    def logged_activities(self) -> None:
        for about, kind, description, logged_ago, follow_up_in, done in FOLLOW_UPS:
            occurred_at = self.at(logged_ago)
            follow_up_date = self.today + timedelta(days=follow_up_in)
            if about in self.deals:
                deal = self.deals[about]
                links = {"contact_id": deal["contact"], "deal_id": deal["id"]}
            else:
                links = {"contact_id": self.contacts[about]["id"], "deal_id": None}
            self.activity(
                kind=kind,
                description=description,
                occurred_at=occurred_at,
                follow_up_date=follow_up_date,
                done=done,
                **links,
            )

        # Logged on each deal, linking the deal and its main contact, during its life.
        for name, deal in self.deals.items():
            is_open = name in {row[0] for row in OPEN_DEALS}
            count = 2 if is_open or name in {row[0] for row in WON_DEALS} else 1
            end = self.now - timedelta(hours=1) if is_open else deal["end"]
            for _ in range(count):
                kind = self.rng.choice(["note", "call", "email"])
                self.activity(
                    kind=kind,
                    description=self.rng.choice(TEXTS[kind]),
                    occurred_at=self.between(deal["start"], end),
                    contact_id=deal["contact"],
                    deal_id=deal["id"],
                )

        # One on each contact who leads no deal.
        leading = {deal["contact"] for deal in self.deals.values()}
        for contact in self.contacts.values():
            if contact["id"] in leading:
                continue
            kind = self.rng.choice(["note", "call", "email"])
            self.activity(
                kind=kind,
                description=self.rng.choice(TEXTS[kind]),
                occurred_at=self.at(self.rng.randint(2, 90)),
                contact_id=contact["id"],
                deal_id=None,
            )


def seed(conn: Connection) -> None:
    """Replace all data with the sample data, in the caller's transaction."""
    saved = clock.fixed()
    now = clock.now()
    builder = _Builder(conn, now)
    try:
        db.clear_all(conn)
        builder.organizations()
        builder.people()
        builder.all_deals()
        clock.set_clock(now)
        builder.logged_activities()
    finally:
        clock.set_clock(saved)


def main() -> None:
    path = config.db_path()
    db.init(path)
    with db.transaction() as conn:
        seed(conn)
        counts = {
            table.name: conn.execute(sa.select(sa.func.count()).select_from(table)).scalar_one()
            for table in (db.organizations, db.contacts, db.deals, db.activities)
        }
    db.engine().dispose()
    print(
        f"Accountable's data is back to the sample data: {counts['organizations']} organizations, "
        f"{counts['contacts']} contacts, {counts['deals']} deals and {counts['activities']} activities."
    )


if __name__ == "__main__":
    main()
