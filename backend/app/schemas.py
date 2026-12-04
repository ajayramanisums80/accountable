import datetime as dt
import re
from typing import Annotated, Literal
from urllib.parse import urlparse

from email_validator import EmailNotValidError, validate_email
from fastapi import Path
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

SQLITE_INT_MAX = 2**63 - 1

SqliteId = Annotated[int, Field(ge=1, le=SQLITE_INT_MAX)]
PathId = Annotated[int, Path(ge=1, le=SQLITE_INT_MAX)]
NonNegInt = Annotated[int, Field(ge=0, le=SQLITE_INT_MAX)]

ContactStatus = Literal["lead", "qualified", "customer"]
DealStage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
ManualActivityKind = Literal["note", "call", "email"]
ActivityKind = Literal["note", "call", "email", "stage_change"]

DEAL_STAGES: tuple[DealStage, ...] = (
    "New",
    "Qualified",
    "Proposal",
    "Negotiation",
    "Won",
    "Lost",
)
OPEN_STAGES: tuple[DealStage, ...] = ("New", "Qualified", "Proposal", "Negotiation")
CLOSED_STAGES: frozenset[str] = frozenset({"Won", "Lost"})
FUNNEL_STAGES: tuple[DealStage, ...] = ("New", "Qualified", "Proposal", "Negotiation", "Won")

STAGE_DEFAULT_PROBABILITY: dict[str, int] = {
    "New": 10,
    "Qualified": 25,
    "Proposal": 50,
    "Negotiation": 75,
    "Won": 100,
    "Lost": 0,
}

_HOST_RE = re.compile(
    r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$"
)
_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def strip_required(value: str, field_label: str = "Value") -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_label} is required.")
    return cleaned


def strip_optional(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned if cleaned else None


def normalize_website(value: str | None) -> str | None:
    cleaned = strip_optional(value)
    if cleaned is None:
        return None
    if any(ch.isspace() for ch in cleaned):
        raise ValueError("Website must not contain spaces.")
    if "://" not in cleaned and ":" in cleaned.split("/", 1)[0]:
        raise ValueError("Website must use http://, https://, or a valid domain name.")
    candidate = cleaned if "://" in cleaned else f"https://{cleaned}"
    parsed = urlparse(candidate)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc or not parsed.hostname:
        raise ValueError("Website must be a valid http(s) URL or domain.")
    host = parsed.hostname
    if not _HOST_RE.match(host):
        raise ValueError("Website must contain a valid domain name.")
    if len(candidate) > 500:
        raise ValueError("Website must be 500 characters or fewer.")
    return candidate


def validate_trimmed_email(value: str) -> str:
    cleaned = strip_required(value, "Email")
    try:
        info = validate_email(cleaned, check_deliverability=False)
    except EmailNotValidError as exc:
        raise ValueError("Please enter a valid email address.") from exc
    return info.original.strip()


def validate_iso_date(value: str) -> str:
    cleaned = value.strip()
    if not _DATE_RE.match(cleaned):
        raise ValueError("Date must be in YYYY-MM-DD format.")
    try:
        dt.date.fromisoformat(cleaned)
    except ValueError as exc:
        raise ValueError("Date must be a valid calendar date.") from exc
    return cleaned


def validate_iso_datetime(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("Occurred timestamp is required.")
    try:
        parsed = dt.datetime.fromisoformat(cleaned.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError("Occurred timestamp must be a valid ISO-8601 date/time.") from exc
    if parsed.tzinfo is not None:
        parsed = parsed.astimezone().replace(tzinfo=None)
    return parsed.isoformat(timespec="seconds")


def reject_null_fields(model: BaseModel, required_labels: dict[str, str]) -> None:
    """Reject explicit null values for required scalar/FK fields on partial updates."""
    for field_name, label in required_labels.items():
        if field_name in model.model_fields_set and getattr(model, field_name) is None:
            raise ValueError(f"{label} is required.")


class OrmModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# --- Organizations ---


class OrganizationCreate(BaseModel):
    name: str = Field(max_length=255)
    website: str | None = Field(default=None, max_length=500)
    industry: str | None = Field(default=None, max_length=255)
    notes: str | None = Field(default=None, max_length=10000)

    @field_validator("name")
    @classmethod
    def _name(cls, v: str) -> str:
        return strip_required(v, "Organization name")

    @field_validator("website")
    @classmethod
    def _website(cls, v: str | None) -> str | None:
        return normalize_website(v)

    @field_validator("industry", "notes")
    @classmethod
    def _optional_text(cls, v: str | None) -> str | None:
        return strip_optional(v)


class OrganizationUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=255)
    website: str | None = Field(default=None, max_length=500)
    industry: str | None = Field(default=None, max_length=255)
    notes: str | None = Field(default=None, max_length=10000)

    @field_validator("name")
    @classmethod
    def _name(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return strip_required(v, "Organization name")

    @field_validator("website")
    @classmethod
    def _website(cls, v: str | None) -> str | None:
        return normalize_website(v)

    @field_validator("industry", "notes")
    @classmethod
    def _optional_text(cls, v: str | None) -> str | None:
        return strip_optional(v)

    @model_validator(mode="after")
    def _reject_nulls(self) -> "OrganizationUpdate":
        reject_null_fields(self, {"name": "Organization name"})
        return self


class OrganizationOut(OrmModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contacts_count: int = 0
    deals_count: int = 0
    open_deals_count: int = 0
    open_deals_value: int = 0
    created_at: str
    updated_at: str


class OrganizationDeleteResult(BaseModel):
    deleted_id: int
    unlinked_contacts: int
    unlinked_deals: int


# --- Contacts ---


class ContactCreate(BaseModel):
    name: str = Field(max_length=255)
    email: str = Field(max_length=320)
    phone: str | None = Field(default=None, max_length=64)
    job_title: str | None = Field(default=None, max_length=255)
    organization_id: SqliteId
    status: ContactStatus = "lead"

    @field_validator("name")
    @classmethod
    def _name(cls, v: str) -> str:
        return strip_required(v, "Contact name")

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return validate_trimmed_email(v)

    @field_validator("phone", "job_title")
    @classmethod
    def _optional_text(cls, v: str | None) -> str | None:
        return strip_optional(v)


class ContactUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=255)
    email: str | None = Field(default=None, max_length=320)
    phone: str | None = Field(default=None, max_length=64)
    job_title: str | None = Field(default=None, max_length=255)
    organization_id: SqliteId | None = None
    status: ContactStatus | None = None

    @field_validator("name")
    @classmethod
    def _name(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return strip_required(v, "Contact name")

    @field_validator("email")
    @classmethod
    def _email(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return validate_trimmed_email(v)

    @field_validator("phone", "job_title")
    @classmethod
    def _optional_text(cls, v: str | None) -> str | None:
        return strip_optional(v)

    @model_validator(mode="after")
    def _reject_nulls(self) -> "ContactUpdate":
        reject_null_fields(
            self,
            {
                "name": "Contact name",
                "email": "Email",
                "organization_id": "Organization",
                "status": "Status",
            },
        )
        return self


class ContactOut(OrmModel):
    id: int
    name: str
    email: str
    phone: str | None
    job_title: str | None
    organization_id: int | None
    organization_name: str | None = None
    status: ContactStatus
    deals_count: int = 0
    activities_count: int = 0
    created_at: str
    updated_at: str


class ContactDeleteResult(BaseModel):
    deleted_id: int
    deleted_activities: int
    unlinked_deals: int


# --- Deals ---


class DealCreate(BaseModel):
    name: str = Field(max_length=255)
    organization_id: SqliteId
    main_contact_id: SqliteId
    stage: DealStage = "New"
    value: NonNegInt
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: str
    insert_at: NonNegInt | None = None

    @field_validator("name")
    @classmethod
    def _name(cls, v: str) -> str:
        return strip_required(v, "Deal name")

    @field_validator("close_date")
    @classmethod
    def _close_date(cls, v: str) -> str:
        return validate_iso_date(v)


class DealUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=255)
    organization_id: SqliteId | None = None
    main_contact_id: SqliteId | None = None
    stage: DealStage | None = None
    value: NonNegInt | None = None
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: str | None = None

    @field_validator("name")
    @classmethod
    def _name(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return strip_required(v, "Deal name")

    @field_validator("close_date")
    @classmethod
    def _close_date(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return validate_iso_date(v)

    @model_validator(mode="after")
    def _reject_nulls(self) -> "DealUpdate":
        reject_null_fields(
            self,
            {
                "name": "Deal name",
                "organization_id": "Organization",
                "main_contact_id": "Main contact",
                "stage": "Stage",
                "value": "Value",
                "close_date": "Close date",
            },
        )
        if (
            "probability" in self.model_fields_set
            and self.probability is None
            and "stage" not in self.model_fields_set
        ):
            raise ValueError("Probability is required.")
        return self


class DealMoveRequest(BaseModel):
    stage: DealStage
    position: NonNegInt


class DealOut(OrmModel):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None = None
    main_contact_id: int | None
    main_contact_name: str | None = None
    stage: DealStage
    value: int
    probability: int
    expected_revenue: int
    close_date: str
    is_overdue: bool = False
    position: int
    activities_count: int = 0
    created_at: str
    updated_at: str


class DealDeleteResult(BaseModel):
    deleted_id: int
    deleted_activities: int


# --- Activities ---


class ActivityCreate(BaseModel):
    kind: ManualActivityKind
    contact_id: SqliteId | None = None
    deal_id: SqliteId | None = None
    description: str = Field(max_length=10000)
    occurred_at: str
    follow_up_date: str | None = None
    follow_up_done: bool = False

    @field_validator("description")
    @classmethod
    def _description(cls, v: str) -> str:
        return strip_required(v, "Description")

    @field_validator("occurred_at")
    @classmethod
    def _occurred_at(cls, v: str) -> str:
        return validate_iso_datetime(v)

    @field_validator("follow_up_date")
    @classmethod
    def _follow_up_date(cls, v: str | None) -> str | None:
        cleaned = strip_optional(v)
        return validate_iso_date(cleaned) if cleaned is not None else None

    @model_validator(mode="after")
    def _require_parent(self) -> "ActivityCreate":
        if self.contact_id is None and self.deal_id is None:
            raise ValueError("An activity must be linked to a contact or a deal.")
        return self


class ActivityUpdate(BaseModel):
    kind: ManualActivityKind | None = None
    description: str | None = Field(default=None, max_length=10000)
    occurred_at: str | None = None
    follow_up_date: str | None = None
    follow_up_done: bool | None = None

    @field_validator("description")
    @classmethod
    def _description(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return strip_required(v, "Description")

    @field_validator("occurred_at")
    @classmethod
    def _occurred_at(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return validate_iso_datetime(v)

    @field_validator("follow_up_date")
    @classmethod
    def _follow_up_date(cls, v: str | None) -> str | None:
        cleaned = strip_optional(v)
        return validate_iso_date(cleaned) if cleaned is not None else None

    @model_validator(mode="after")
    def _reject_nulls(self) -> "ActivityUpdate":
        reject_null_fields(
            self,
            {
                "kind": "Activity type",
                "description": "Description",
                "occurred_at": "Occurred timestamp",
                "follow_up_done": "Follow-up status",
            },
        )
        return self


class ActivityOut(OrmModel):
    id: int
    kind: ActivityKind
    contact_id: int | None
    contact_name: str | None = None
    deal_id: int | None
    deal_name: str | None = None
    description: str
    occurred_at: str
    follow_up_date: str | None
    follow_up_done: bool
    is_follow_up_overdue: bool = False
    is_system: bool
    source_label: str | None = None
    created_at: str
    updated_at: str


# --- Detail Responses & Dashboard ---


class OrganizationDetailOut(BaseModel):
    organization: OrganizationOut
    contacts: list[ContactOut]
    deals: list[DealOut]
    timeline: list[ActivityOut]


class ContactDetailOut(BaseModel):
    contact: ContactOut
    organization: OrganizationOut | None
    deals: list[DealOut]
    timeline: list[ActivityOut]


class DealDetailOut(BaseModel):
    deal: DealOut
    organization: OrganizationOut | None
    main_contact: ContactOut | None
    timeline: list[ActivityOut]


class DashboardMonthlyWon(BaseModel):
    month: str
    label: str
    revenue_won: int
    deals_won: int


class DashboardStageSummary(BaseModel):
    stage: DealStage
    count: int
    value: int


class DashboardKpis(BaseModel):
    open_pipeline_value: int
    open_deals_count: int
    expected_revenue: int
    won_last_12_months_value: int
    won_last_12_months_count: int
    open_follow_ups_count: int
    overdue_follow_ups_count: int


class DashboardOut(BaseModel):
    today: str
    kpis: DashboardKpis
    stage_funnel: list[DashboardStageSummary]
    monthly_won: list[DashboardMonthlyWon]
    open_follow_ups: list[ActivityOut]
    recent_activity: list[ActivityOut]
