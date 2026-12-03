import sqlalchemy as sa

metadata = sa.MetaData()

organizations = sa.Table(
    "organizations",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True, autoincrement=True),
    sa.Column("name", sa.String(255), nullable=False),
    sa.Column("website", sa.String(500), nullable=True),
    sa.Column("industry", sa.String(255), nullable=True),
    sa.Column("notes", sa.Text, nullable=True),
    sa.Column("created_at", sa.String(64), nullable=False),
    sa.Column("updated_at", sa.String(64), nullable=False),
)

sa.Index(
    "ix_organizations_name_ci",
    sa.func.lower(sa.func.trim(organizations.c.name)),
    unique=True,
)

contacts = sa.Table(
    "contacts",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True, autoincrement=True),
    sa.Column("name", sa.String(255), nullable=False),
    sa.Column("email", sa.String(320), nullable=False),
    sa.Column("phone", sa.String(64), nullable=True),
    sa.Column("job_title", sa.String(255), nullable=True),
    sa.Column(
        "organization_id",
        sa.Integer,
        sa.ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
    ),
    sa.Column("status", sa.String(32), nullable=False, server_default="lead"),
    sa.Column("created_at", sa.String(64), nullable=False),
    sa.Column("updated_at", sa.String(64), nullable=False),
)

sa.Index(
    "ix_contacts_email_ci",
    sa.func.lower(sa.func.trim(contacts.c.email)),
    unique=True,
)
sa.Index("ix_contacts_organization_id", contacts.c.organization_id)
sa.Index("ix_contacts_status", contacts.c.status)

deals = sa.Table(
    "deals",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True, autoincrement=True),
    sa.Column("name", sa.String(255), nullable=False),
    sa.Column(
        "organization_id",
        sa.Integer,
        sa.ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
    ),
    sa.Column(
        "main_contact_id",
        sa.Integer,
        sa.ForeignKey("contacts.id", ondelete="SET NULL"),
        nullable=True,
    ),
    sa.Column("stage", sa.String(32), nullable=False, server_default="New"),
    sa.Column("value", sa.Integer, nullable=False),
    sa.Column("probability", sa.Integer, nullable=False),
    sa.Column("close_date", sa.String(10), nullable=False),
    sa.Column("position", sa.Integer, nullable=False, server_default="0"),
    sa.Column("created_at", sa.String(64), nullable=False),
    sa.Column("updated_at", sa.String(64), nullable=False),
)

sa.Index("ix_deals_stage_position", deals.c.stage, deals.c.position)
sa.Index("ix_deals_organization_id", deals.c.organization_id)
sa.Index("ix_deals_main_contact_id", deals.c.main_contact_id)

activities = sa.Table(
    "activities",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True, autoincrement=True),
    sa.Column("kind", sa.String(32), nullable=False),
    sa.Column(
        "contact_id",
        sa.Integer,
        sa.ForeignKey("contacts.id", ondelete="CASCADE"),
        nullable=True,
    ),
    sa.Column(
        "deal_id",
        sa.Integer,
        sa.ForeignKey("deals.id", ondelete="CASCADE"),
        nullable=True,
    ),
    sa.Column("description", sa.Text, nullable=False),
    sa.Column("occurred_at", sa.String(64), nullable=False),
    sa.Column("follow_up_date", sa.String(10), nullable=True),
    sa.Column("follow_up_done", sa.Boolean, nullable=False, server_default=sa.false()),
    sa.Column("is_system", sa.Boolean, nullable=False, server_default=sa.false()),
    sa.Column("created_at", sa.String(64), nullable=False),
    sa.Column("updated_at", sa.String(64), nullable=False),
)

sa.Index("ix_activities_contact_occurred", activities.c.contact_id, activities.c.occurred_at)
sa.Index("ix_activities_deal_occurred", activities.c.deal_id, activities.c.occurred_at)
sa.Index("ix_activities_followup", activities.c.follow_up_done, activities.c.follow_up_date)
