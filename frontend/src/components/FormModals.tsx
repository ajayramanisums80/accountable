import { useState, type FormEvent } from "react";

import type {
  Activity,
  ActivityInput,
  Contact,
  ContactInput,
  ContactStatus,
  Deal,
  DealInput,
  DealStage,
  ManualActivityKind,
  Organization,
  OrganizationInput,
} from "../types";
import {
  STAGE_META,
  STAGES,
  nowLocalDatetimeInput,
  todayLocalISO,
} from "../utils";
import { Modal } from "./ui";

export function OrganizationModal({
  initial,
  onClose,
  onSave,
}: {
  initial?: Organization | null;
  onClose: () => void;
  onSave: (data: OrganizationInput) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [website, setWebsite] = useState(initial?.website ?? "");
  const [industry, setIndustry] = useState(initial?.industry ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Organization name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: name.trim(),
        website: website.trim() || null,
        industry: industry.trim() || null,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save organization.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={initial ? "Edit organization" : "Add organization"}
      onClose={onClose}
      disableClose={saving}
    >
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="org-name">Name *</label>
          <input
            id="org-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Northstar Manufacturing"
          />
        </div>
        <div className="form-row-2">
          <div className="field">
            <label htmlFor="org-industry">Industry</label>
            <input
              id="org-industry"
              className="input"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="Logistics"
            />
          </div>
          <div className="field">
            <label htmlFor="org-website">Website</label>
            <input
              id="org-website"
              className="input"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="company.example"
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="org-notes">Notes</label>
          <textarea
            id="org-notes"
            className="textarea"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Key buying context or account notes"
          />
        </div>
        {error ? <div className="form-error">{error}</div> : null}
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving
              ? "Saving..."
              : initial
                ? "Save changes"
                : "Create organization"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ContactModal({
  initial,
  defaultOrganizationId,
  organizations,
  onClose,
  onSave,
}: {
  initial?: Contact | null;
  defaultOrganizationId?: number | null;
  organizations: Organization[];
  onClose: () => void;
  onSave: (data: ContactInput) => Promise<void>;
}) {
  const initialOrg = initial
    ? (initial.organization_id ?? "")
    : (defaultOrganizationId ?? organizations[0]?.id ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [jobTitle, setJobTitle] = useState(initial?.job_title ?? "");
  const [organizationId, setOrganizationId] = useState<string>(
    initialOrg ? String(initialOrg) : "",
  );
  const [status, setStatus] = useState<ContactStatus>(
    initial?.status ?? "lead",
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Contact name is required.");
      return;
    }
    if (!email.trim()) {
      setError("Email is required.");
      return;
    }
    if (!organizationId) {
      setError("Organization is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        job_title: jobTitle.trim() || null,
        organization_id: Number(organizationId),
        status,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save contact.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={initial ? "Edit contact" : "Add contact"}
      onClose={onClose}
      disableClose={saving}
    >
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="form-row-2">
          <div className="field">
            <label htmlFor="contact-name">Name *</label>
            <input
              id="contact-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Sample"
            />
          </div>
          <div className="field">
            <label htmlFor="contact-email">Email *</label>
            <input
              id="contact-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@company.example"
            />
          </div>
        </div>
        <div className="form-row-2">
          <div className="field">
            <label htmlFor="contact-org">Organization *</label>
            <select
              id="contact-org"
              className="select"
              value={organizationId}
              onChange={(e) => setOrganizationId(e.target.value)}
            >
              <option value="">Select organization</option>
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="contact-status">Status *</label>
            <select
              id="contact-status"
              className="select"
              value={status}
              onChange={(e) => setStatus(e.target.value as ContactStatus)}
            >
              <option value="lead">Lead</option>
              <option value="qualified">Qualified</option>
              <option value="customer">Customer</option>
            </select>
          </div>
        </div>
        <div className="form-row-2">
          <div className="field">
            <label htmlFor="contact-phone">Phone</label>
            <input
              id="contact-phone"
              className="input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1-555-0100"
            />
          </div>
          <div className="field">
            <label htmlFor="contact-title">Job title</label>
            <input
              id="contact-title"
              className="input"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="VP of Operations"
            />
          </div>
        </div>
        {error ? <div className="form-error">{error}</div> : null}
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : initial ? "Save changes" : "Create contact"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function DealModal({
  initial,
  defaultStage = "New",
  defaultOrganizationId,
  organizations,
  contacts,
  onClose,
  onSave,
}: {
  initial?: Deal | null;
  defaultStage?: DealStage;
  defaultOrganizationId?: number | null;
  organizations: Organization[];
  contacts: Contact[];
  onClose: () => void;
  onSave: (data: DealInput) => Promise<void>;
}) {
  const startStage = initial?.stage ?? defaultStage;
  const startOrgId = initial?.organization_id ?? defaultOrganizationId ?? "";
  const [name, setName] = useState(initial?.name ?? "");
  const [organizationId, setOrganizationId] = useState<string>(
    startOrgId ? String(startOrgId) : "",
  );
  const [mainContactId, setMainContactId] = useState<string>(
    initial?.main_contact_id ? String(initial.main_contact_id) : "",
  );
  const [stage, setStage] = useState<DealStage>(startStage);
  const [value, setValue] = useState<string>(
    initial ? String(initial.value) : "",
  );
  const [probability, setProbability] = useState<string>(
    initial
      ? String(initial.probability)
      : String(STAGE_META[startStage].defaultProbability),
  );
  const [closeDate, setCloseDate] = useState<string>(
    initial?.close_date ?? todayLocalISO(),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredContacts = contacts.filter(
    (c) =>
      organizationId !== "" && c.organization_id === Number(organizationId),
  );

  function handleOrganizationChange(nextOrgId: string) {
    setOrganizationId(nextOrgId);
    const matching = contacts.filter(
      (c) => nextOrgId !== "" && c.organization_id === Number(nextOrgId),
    );
    const stillValid = matching.some((c) => String(c.id) === mainContactId);
    if (!stillValid) {
      setMainContactId("");
    }
  }

  function handleStageChange(nextStage: DealStage) {
    setStage(nextStage);
    setProbability(String(STAGE_META[nextStage].defaultProbability));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Deal name is required.");
      return;
    }
    if (!organizationId) {
      setError("Organization is required.");
      return;
    }
    if (!mainContactId) {
      setError("Main contact is required.");
      return;
    }
    const parsedValue = Number(value);
    if (
      value.trim() === "" ||
      !Number.isInteger(parsedValue) ||
      parsedValue < 0
    ) {
      setError("Value must be a whole dollar amount (0 or greater).");
      return;
    }
    const parsedProb = Number(probability);
    if (
      probability.trim() === "" ||
      !Number.isInteger(parsedProb) ||
      parsedProb < 0 ||
      parsedProb > 100
    ) {
      setError("Probability must be an integer between 0 and 100.");
      return;
    }
    if (!closeDate) {
      setError("Close date is required.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: name.trim(),
        organization_id: Number(organizationId),
        main_contact_id: Number(mainContactId),
        stage,
        value: parsedValue,
        probability: parsedProb,
        close_date: closeDate,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save deal.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={initial ? "Edit deal" : "Add deal"}
      onClose={onClose}
      disableClose={saving}
    >
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="deal-name">Deal name *</label>
          <input
            id="deal-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enterprise annual rollout"
          />
        </div>
        <div className="form-row-2">
          <div className="field">
            <label htmlFor="deal-org">Organization *</label>
            <select
              id="deal-org"
              className="select"
              value={organizationId}
              onChange={(e) => handleOrganizationChange(e.target.value)}
            >
              <option value="">Select organization</option>
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="deal-contact">Main contact *</label>
            <select
              id="deal-contact"
              className="select"
              value={mainContactId}
              onChange={(e) => setMainContactId(e.target.value)}
              disabled={!organizationId}
            >
              <option value="">
                {organizationId
                  ? filteredContacts.length > 0
                    ? "Select main contact"
                    : "No contacts in selected organization"
                  : "Select an organization first"}
              </option>
              {filteredContacts.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {contact.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row-2">
          <div className="field">
            <label htmlFor="deal-stage">Stage *</label>
            <select
              id="deal-stage"
              className="select"
              value={stage}
              onChange={(e) => handleStageChange(e.target.value as DealStage)}
            >
              {STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="deal-close-date">Close date *</label>
            <input
              id="deal-close-date"
              type="date"
              className="input mono"
              value={closeDate}
              onChange={(e) => setCloseDate(e.target.value)}
            />
          </div>
        </div>
        <div className="form-row-2">
          <div className="field">
            <label htmlFor="deal-value">Value (USD) *</label>
            <input
              id="deal-value"
              type="number"
              min={0}
              step={1}
              className="input mono"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="45000"
            />
          </div>
          <div className="field">
            <label htmlFor="deal-probability">Probability (%) *</label>
            <input
              id="deal-probability"
              type="number"
              min={0}
              max={100}
              step={1}
              className="input mono"
              value={probability}
              onChange={(e) => setProbability(e.target.value)}
            />
          </div>
        </div>
        {error ? <div className="form-error">{error}</div> : null}
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : initial ? "Save changes" : "Create deal"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ActivityModal({
  initial,
  contactId,
  dealId,
  onClose,
  onSave,
}: {
  initial?: Activity | null;
  contactId?: number | null;
  dealId?: number | null;
  onClose: () => void;
  onSave: (data: ActivityInput) => Promise<void>;
}) {
  const initialKind: ManualActivityKind =
    initial && initial.kind !== "stage_change" ? initial.kind : "call";
  const [kind, setKind] = useState<ManualActivityKind>(initialKind);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [occurredAt, setOccurredAt] = useState(
    initial ? initial.occurred_at.slice(0, 16) : nowLocalDatetimeInput(),
  );
  const [followUpDate, setFollowUpDate] = useState(
    initial?.follow_up_date ?? "",
  );
  const [followUpDone, setFollowUpDone] = useState(
    initial?.follow_up_done ?? false,
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!description.trim()) {
      setError("Description is required.");
      return;
    }
    if (!occurredAt) {
      setError("Date and time are required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        kind,
        contact_id: initial ? initial.contact_id : (contactId ?? null),
        deal_id: initial ? initial.deal_id : (dealId ?? null),
        description: description.trim(),
        occurred_at: occurredAt.length === 16 ? `${occurredAt}:00` : occurredAt,
        follow_up_date: followUpDate || null,
        follow_up_done: followUpDate ? followUpDone : false,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save activity.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={initial ? "Edit activity" : "Log activity"}
      onClose={onClose}
      disableClose={saving}
    >
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="form-row-2">
          <div className="field">
            <label htmlFor="act-kind">Type *</label>
            <select
              id="act-kind"
              className="select"
              value={kind}
              onChange={(e) => setKind(e.target.value as ManualActivityKind)}
            >
              <option value="call">Call</option>
              <option value="email">Email</option>
              <option value="note">Note</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="act-occurred">Date and time *</label>
            <input
              id="act-occurred"
              type="datetime-local"
              className="input mono"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="act-description">Description *</label>
          <textarea
            id="act-description"
            className="textarea"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Summarize the conversation or next step"
          />
        </div>
        <div className="form-row-2">
          <div className="field">
            <label htmlFor="act-followup">Follow-up date</label>
            <input
              id="act-followup"
              type="date"
              className="input mono"
              value={followUpDate}
              onChange={(e) => {
                setFollowUpDate(e.target.value);
                if (!e.target.value) setFollowUpDone(false);
              }}
            />
          </div>
          {followUpDate ? (
            <div className="field" style={{ justifyContent: "flex-end" }}>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={followUpDone}
                  onChange={(e) => setFollowUpDone(e.target.checked)}
                />
                <span>Follow-up completed</span>
              </label>
            </div>
          ) : (
            <div />
          )}
        </div>
        {error ? <div className="form-error">{error}</div> : null}
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : initial ? "Save changes" : "Log activity"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
