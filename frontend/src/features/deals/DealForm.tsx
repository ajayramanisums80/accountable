import { useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ApiError, errorMessage } from "../../lib/api";
import { isoDate } from "../../lib/format";
import { MAX_DEAL_VALUE, formatMoneyInput, isMoneyText, parseMoney } from "../../lib/money";
import { STAGES, isClosed, type StageKey } from "../../lib/stages";
import { Dialog } from "../../components/Dialog";
import { Field, FormError } from "../../components/Field";
import { toast } from "../../components/Toasts";
import { useContacts } from "../contacts/api";
import { useOrganizations } from "../organizations/api";
import { contactMustBeCleared, newDealFields, pickStage, type StageFields } from "./dealStage";
import { useDealChanges, type Deal, type DealBody } from "./api";

const schema = z.object({
  name: z.string().trim().min(1, "Enter a name"),
  organization_id: z.string().min(1, "Pick an organization"),
  main_contact_id: z.string().min(1, "Pick a main contact"),
  stage: z.enum(["new", "qualified", "proposal", "negotiation", "won", "lost"]),
  value: z
    .string()
    .refine(isMoneyText, "Enter a whole number of dollars, such as 12500")
    // A number too large to hold exactly reads as null, so it counts as too large.
    .refine(
      (v) => !isMoneyText(v) || (parseMoney(v) ?? Infinity) <= MAX_DEAL_VALUE,
      "Enter a value up to $1,000,000,000,000",
    ),
  probability: z
    .string()
    .refine(
      (v) => v === "" || (/^\d+$/.test(v.trim()) && Number(v) >= 0 && Number(v) <= 100),
      "Enter a whole percentage from 0 to 100",
    ),
  close_date: z.string().min(1, "Enter a close date"),
});

type Values = z.infer<typeof schema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deal?: Deal;
  // Starting values for a new deal, such as the column it's added in.
  initial?: { organizationId?: number; stage?: StageKey };
  onSaved?: (deal: Deal) => void;
};

export function DealForm({ open, onOpenChange, deal, initial, onSaved }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={deal ? "Edit deal" : "New deal"} width={560}>
      {open && <DealFormBody deal={deal} initial={initial} onClose={() => onOpenChange(false)} onSaved={onSaved} />}
    </Dialog>
  );
}

type BodyProps = {
  deal?: Deal;
  initial?: Props["initial"];
  onClose: () => void;
  onSaved?: (deal: Deal) => void;
};

// The organization and contact lists load first, so the pickers can show
// their starting values.
function DealFormBody(props: BodyProps) {
  const organizations = useOrganizations();
  const contacts = useContacts();
  const failed = organizations.error ?? contacts.error;
  if (failed) return <FormError>{errorMessage(failed)}</FormError>;
  if (!organizations.data || !contacts.data) return <p className="muted">Loading…</p>;
  return <DealFields {...props} organizations={organizations} contacts={contacts} />;
}

// The form's starting values: the deal's own, or for a new deal, the stage's
// usual probability and close date, and the organization it's being added to.
function startingValues(deal: Deal | undefined, initial: BodyProps["initial"], today: string): Values {
  const start: StageFields = deal
    ? {
        stage: deal.stage,
        probability: String(deal.probability),
        close_date: deal.close_date,
        probabilityTyped: false,
        closeDateTyped: false,
      }
    : newDealFields(initial?.stage ?? "new", today);
  return {
    name: deal?.name ?? "",
    organization_id: String(deal ? (deal.organization_id ?? "") : (initial?.organizationId ?? "")),
    main_contact_id: String(deal?.main_contact_id ?? ""),
    stage: start.stage,
    value: deal ? formatMoneyInput(deal.value) : "",
    probability: start.probability,
    close_date: start.close_date,
  };
}

function DealFields({
  deal,
  initial,
  onClose,
  onSaved,
  organizations,
  contacts,
}: BodyProps & {
  organizations: ReturnType<typeof useOrganizations>;
  contacts: ReturnType<typeof useContacts>;
}) {
  const id = useId();
  const today = isoDate();
  const { save } = useDealChanges();
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [typed, setTyped] = useState({ probability: false, closeDate: false });

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: startingValues(deal, initial, today),
  });

  const organizationId = useWatch({ control, name: "organization_id" });
  const orgOptions = useMemo(
    () => [...(organizations.data ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
    [organizations.data],
  );
  // Only contacts at the chosen organization, plus a closed deal's own contact
  // who has since moved, so editing it doesn't lose them.
  const contactOptions = useMemo(() => {
    const all = contacts.data ?? [];
    const here = all.filter((c) => String(c.organization_id ?? "") === organizationId && organizationId !== "");
    const own = deal?.main_contact_id ? all.find((c) => c.id === deal.main_contact_id) : undefined;
    if (own && !here.includes(own) && String(deal?.organization_id ?? "") === organizationId && isClosed(deal!.stage)) {
      here.push(own);
    }
    return here.sort((a, b) => a.name.localeCompare(b.name));
  }, [contacts.data, organizationId, deal]);

  const orgField = register("organization_id");
  const stageField = register("stage");
  const probabilityField = register("probability");
  const closeDateField = register("close_date");

  function onStageChange(stage: StageKey) {
    const fields = pickStage(
      {
        stage: getValues("stage"),
        probability: getValues("probability"),
        close_date: getValues("close_date"),
        probabilityTyped: false,
        closeDateTyped: false,
      },
      stage,
      today,
    );
    setValue("probability", fields.probability);
    setValue("close_date", fields.close_date);
    setTyped({ probability: false, closeDate: false });
    clearErrors(["probability", "close_date"]);

    const contactId = Number(getValues("main_contact_id"));
    const contact = (contacts.data ?? []).find((c) => c.id === contactId);
    if (
      contact &&
      contactMustBeCleared({
        savedStage: deal?.stage,
        newStage: stage,
        organizationId: Number(getValues("organization_id")) || null,
        contactOrganizationId: contact.organization_id,
      })
    ) {
      setValue("main_contact_id", "");
      const orgName =
        orgOptions.find((o) => String(o.id) === getValues("organization_id"))?.name ?? "this organization";
      setNotice(`${contact.name} no longer works at ${orgName}. Pick a main contact before saving.`);
    }
  }

  async function submit(values: Values) {
    setFormError(null);
    const body: DealBody = {
      name: values.name.trim(),
      organization_id: Number(values.organization_id),
      main_contact_id: Number(values.main_contact_id),
      stage: values.stage,
      value: parseMoney(values.value),
      probability: values.probability === "" ? null : Number(values.probability),
      close_date: values.close_date,
      probability_typed: typed.probability,
      close_date_typed: typed.closeDate,
    };
    try {
      const saved = await save.mutateAsync({ id: deal?.id, body });
      toast("Deal saved");
      onClose();
      onSaved?.(saved);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) {
        for (const [field, message] of Object.entries(err.fields)) setError(field as keyof Values, { message });
      } else {
        setFormError(errorMessage(err));
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} noValidate aria-label="Deal">
      <FormError>{formError}</FormError>
      {notice && (
        <div className="form-notice" role="status" data-testid="contact-cleared">
          {notice}
        </div>
      )}
      <div className="form-grid">
        <Field label="Name" htmlFor={`${id}-name`} required error={errors.name?.message} wide>
          <input id={`${id}-name`} className="input" aria-invalid={Boolean(errors.name)} {...register("name")} />
        </Field>
        <Field label="Organization" htmlFor={`${id}-org`} required error={errors.organization_id?.message}>
          <select
            id={`${id}-org`}
            className="input"
            aria-invalid={Boolean(errors.organization_id)}
            {...orgField}
            onChange={(event) => {
              orgField.onChange(event);
              // A deal changing organization needs a contact there.
              setValue("main_contact_id", "");
            }}
          >
            <option value="">Choose an organization</option>
            {orgOptions.map((o) => (
              <option key={o.id} value={String(o.id)}>
                {o.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Main contact" htmlFor={`${id}-contact`} required error={errors.main_contact_id?.message}>
          <select
            id={`${id}-contact`}
            className="input"
            aria-invalid={Boolean(errors.main_contact_id)}
            {...register("main_contact_id")}
          >
            <option value="">{organizationId ? "Choose a main contact" : "Choose an organization first"}</option>
            {contactOptions.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Stage" htmlFor={`${id}-stage`}>
          <select
            id={`${id}-stage`}
            className="input"
            {...stageField}
            onChange={(event) => {
              stageField.onChange(event);
              onStageChange(event.target.value as StageKey);
            }}
          >
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Value" htmlFor={`${id}-value`} required error={errors.value?.message}>
          <div className="money-input" data-invalid={Boolean(errors.value)}>
            <span aria-hidden>$</span>
            <input
              id={`${id}-value`}
              inputMode="numeric"
              placeholder="12,500"
              aria-invalid={Boolean(errors.value)}
              {...register("value")}
            />
          </div>
        </Field>
        <Field label="Probability of close (%)" htmlFor={`${id}-probability`} error={errors.probability?.message}>
          <input
            id={`${id}-probability`}
            className="input mono"
            inputMode="numeric"
            aria-invalid={Boolean(errors.probability)}
            {...probabilityField}
            onChange={(event) => {
              probabilityField.onChange(event);
              setTyped((t) => ({ ...t, probability: true }));
            }}
          />
        </Field>
        <Field label="Close date" htmlFor={`${id}-close`} required error={errors.close_date?.message}>
          <input
            id={`${id}-close`}
            type="date"
            className="input"
            aria-invalid={Boolean(errors.close_date)}
            {...closeDateField}
            onChange={(event) => {
              closeDateField.onChange(event);
              setTyped((t) => ({ ...t, closeDate: true }));
            }}
          />
        </Field>
      </div>
      <div className="dialog-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn" disabled={isSubmitting}>
          Save deal
        </button>
      </div>
    </form>
  );
}
