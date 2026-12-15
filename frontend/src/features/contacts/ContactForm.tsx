import { useId, useMemo, useState } from "react";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ApiError, errorMessage } from "../../lib/api";
import { Dialog } from "../../components/Dialog";
import { Field, FormError } from "../../components/Field";
import { toast } from "../../components/Toasts";
import { useOrganizations } from "../organizations/api";
import { ContactMoveDialog } from "./ContactMoveDialog";
import { STATUSES, useContactChanges, type Contact, type ContactBody, type MoveDeal } from "./api";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const schema = z.object({
  name: z.string().trim().min(1, "Enter a name"),
  email: z
    .string()
    .trim()
    .min(1, "Enter an email address")
    .refine((value) => EMAIL.test(value), "Enter an email address such as jane@acme.com"),
  phone: z.string(),
  job_title: z.string(),
  organization_id: z.string().min(1, "Pick an organization"),
  status: z.enum(["lead", "qualified", "customer"]),
});

type Values = z.infer<typeof schema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact?: Contact;
  // Starts the form with this organization, as on an organization's page.
  organizationId?: number;
  onSaved?: (contact: Contact) => void;
};

export function ContactForm({ open, onOpenChange, contact, organizationId, onSaved }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={contact ? "Edit contact" : "New contact"}>
      {open && (
        <ContactFormBody
          contact={contact}
          organizationId={organizationId}
          onClose={() => onOpenChange(false)}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}

type Duplicate = { id: number; name: string };
type Move = { message: string; deals: MoveDeal[]; body: ContactBody };

type BodyProps = {
  contact?: Contact;
  organizationId?: number;
  onClose: () => void;
  onSaved?: (contact: Contact) => void;
};

// The organization list loads first, so the picker can show its starting value.
function ContactFormBody(props: BodyProps) {
  const organizations = useOrganizations();
  if (organizations.isError) return <FormError>{errorMessage(organizations.error)}</FormError>;
  if (!organizations.data) return <p className="muted">Loading…</p>;
  return <ContactFields {...props} organizations={organizations.data} />;
}

// The form's starting values: the contact's own, or for a new contact, the
// organization it's being added to.
function startingValues(contact: Contact | undefined, organizationId: number | undefined): Values {
  return {
    name: contact?.name ?? "",
    email: contact?.email ?? "",
    phone: contact?.phone ?? "",
    job_title: contact?.job_title ?? "",
    organization_id: String(contact ? (contact.organization_id ?? "") : (organizationId ?? "")),
    status: contact?.status ?? "lead",
  };
}

function ContactFields({
  contact,
  organizationId,
  onClose,
  onSaved,
  organizations,
}: BodyProps & { organizations: { id: number; name: string }[] }) {
  const id = useId();
  const { save } = useContactChanges();
  const [formError, setFormError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<Duplicate | null>(null);
  const [move, setMove] = useState<Move | null>(null);
  const options = useMemo(() => [...organizations].sort((a, b) => a.name.localeCompare(b.name)), [organizations]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: startingValues(contact, organizationId),
  });

  async function send(body: ContactBody) {
    setFormError(null);
    setDuplicate(null);
    try {
      const saved = await save.mutateAsync({ id: contact?.id, body });
      setMove(null);
      toast("Contact saved");
      onClose();
      onSaved?.(saved);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.details.reason === "duplicate_email") {
        setDuplicate({ id: Number(err.details.contact_id), name: String(err.details.contact_name) });
        setError("email", { message: err.message });
      } else if (err instanceof ApiError && err.status === 409 && err.details.reason === "move") {
        setMove({ message: err.message, deals: err.details.deals as MoveDeal[], body });
      } else if (err instanceof ApiError && Object.keys(err.fields).length) {
        for (const [field, message] of Object.entries(err.fields)) setError(field as keyof Values, { message });
      } else {
        setFormError(errorMessage(err));
      }
    }
  }

  function submit(values: Values) {
    return send({
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || null,
      job_title: values.job_title.trim() || null,
      organization_id: Number(values.organization_id),
      status: values.status,
    });
  }

  return (
    <>
      <form onSubmit={handleSubmit(submit)} noValidate aria-label="Contact">
        <FormError>{formError}</FormError>
        <div className="form-grid">
          <Field label="Name" htmlFor={`${id}-name`} required error={errors.name?.message}>
            <input id={`${id}-name`} className="input" aria-invalid={Boolean(errors.name)} {...register("name")} />
          </Field>
          <Field label="Email" htmlFor={`${id}-email`} required error={errors.email?.message}>
            <input
              id={`${id}-email`}
              type="email"
              className="input"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {duplicate && (
              <Link to={`/contacts/${duplicate.id}`} className="field-link" onClick={onClose}>
                Open {duplicate.name}
              </Link>
            )}
          </Field>
          <Field label="Phone" htmlFor={`${id}-phone`}>
            <input id={`${id}-phone`} className="input" {...register("phone")} />
          </Field>
          <Field label="Job title" htmlFor={`${id}-title`}>
            <input id={`${id}-title`} className="input" {...register("job_title")} />
          </Field>
          <Field label="Organization" htmlFor={`${id}-org`} required error={errors.organization_id?.message}>
            <select
              id={`${id}-org`}
              className="input"
              aria-invalid={Boolean(errors.organization_id)}
              {...register("organization_id")}
            >
              <option value="">Choose an organization</option>
              {options.map((o) => (
                <option key={o.id} value={String(o.id)}>
                  {o.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status" htmlFor={`${id}-status`}>
            <select id={`${id}-status`} className="input" {...register("status")}>
              {STATUSES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn" disabled={isSubmitting}>
            Save contact
          </button>
        </div>
      </form>
      <ContactMoveDialog
        open={move !== null}
        message={move?.message ?? ""}
        deals={move?.deals ?? []}
        busy={save.isPending}
        onCancel={() => setMove(null)}
        onConfirm={() => move && send({ ...move.body, confirm_move: true })}
      />
    </>
  );
}
