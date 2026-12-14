import { useEffect, useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail, Phone, StickyNote } from "lucide-react";
import { ApiError, errorMessage } from "../../lib/api";
import { isoDateTimeLocal, toDate } from "../../lib/format";
import { Field, FormError } from "../../components/Field";
import type { Activity, ActivityFields, LoggedKind, NewActivity } from "./api";

// The inline form at the top of a timeline, also used to edit a logged activity.
// On an organization's page it has an About field to pick one of its contacts or deals.

export type AboutOption = { value: string; label: string; group: "Contacts" | "Deals" };

type Props = {
  // What the activity is logged on. Leave out on an organization's page, which uses About.
  target?: { contact_id?: number; deal_id?: number };
  about?: AboutOption[];
  // An activity to edit, instead of logging a new one.
  editing?: Activity;
  onSubmit: (body: NewActivity) => Promise<unknown>;
  onDone?: () => void;
};

const KINDS: { kind: LoggedKind; label: string; icon: typeof StickyNote }[] = [
  { kind: "note", label: "Note", icon: StickyNote },
  { kind: "call", label: "Call", icon: Phone },
  { kind: "email", label: "Email", icon: Mail },
];

function schema(needsAbout: boolean) {
  return z.object({
    about: needsAbout ? z.string().min(1, "Pick a contact or deal") : z.string(),
    kind: z.enum(["note", "call", "email"], { message: "Pick Note, Call or Email" }),
    description: z.string().trim().min(1, "Enter a description"),
    occurred_at: z
      .string()
      .min(1, "Enter when it happened")
      .refine((value) => toDate(value).getTime() <= Date.now(), "When it happened can't be later than now"),
    follow_up_date: z.string(),
    done: z.boolean(),
  });
}

type Values = z.infer<ReturnType<typeof schema>>;

function emptyValues(): Values {
  return { about: "", kind: "note", description: "", occurred_at: isoDateTimeLocal(), follow_up_date: "", done: false };
}

function valuesFrom(activity: Activity): Values {
  return {
    about: "",
    kind: activity.kind as LoggedKind,
    description: activity.description,
    occurred_at: isoDateTimeLocal(toDate(activity.occurred_at)),
    follow_up_date: activity.follow_up_date ?? "",
    done: activity.done,
  };
}

export function LogActivityForm({ target, about, editing, onSubmit, onDone }: Props) {
  const id = useId();
  const needsAbout = !editing && about !== undefined;
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema(needsAbout)),
    defaultValues: editing ? valuesFrom(editing) : emptyValues(),
  });
  const kind = useWatch({ control, name: "kind" });
  const followUp = useWatch({ control, name: "follow_up_date" });

  useEffect(() => {
    if (!followUp) setValue("done", false);
  }, [followUp, setValue]);

  async function submit(values: Values) {
    setFormError(null);
    const fields: ActivityFields = {
      kind: values.kind,
      description: values.description.trim(),
      occurred_at: values.occurred_at,
      follow_up_date: values.follow_up_date || null,
      done: Boolean(values.follow_up_date) && values.done,
    };
    let links: Pick<NewActivity, "contact_id" | "deal_id"> = {};
    if (!editing) {
      if (needsAbout) {
        const [type, rawId] = values.about.split(":");
        links = type === "deal" ? { deal_id: Number(rawId) } : { contact_id: Number(rawId) };
      } else {
        links = { ...target };
      }
    }
    try {
      await onSubmit({ ...fields, ...links });
      if (!editing) reset({ ...emptyValues(), about: values.about });
      onDone?.();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) {
        for (const [field, message] of Object.entries(err.fields)) {
          setError(field as keyof Values, { message });
        }
      } else {
        setFormError(errorMessage(err));
      }
    }
  }

  const now = isoDateTimeLocal();
  return (
    <form
      className={editing ? "log-form log-form-edit" : "log-form"}
      onSubmit={handleSubmit(submit)}
      noValidate
      aria-label={editing ? "Edit activity" : "Log activity"}
    >
      <FormError>{formError}</FormError>
      {needsAbout && (
        <Field label="About" htmlFor={`${id}-about`} required error={errors.about?.message}>
          <select id={`${id}-about`} className="input" {...register("about")} aria-invalid={Boolean(errors.about)}>
            <option value="">Choose a contact or deal</option>
            {(["Contacts", "Deals"] as const).map((group) => {
              const options = about!.filter((o) => o.group === group);
              if (!options.length) return null;
              return (
                <optgroup key={group} label={group}>
                  {options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
        </Field>
      )}

      <div className="kind-buttons" role="group" aria-label="Type">
        {KINDS.map(({ kind: k, label, icon: Icon }) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            className="kind-btn"
            onClick={() => setValue("kind", k)}
          >
            <Icon size={15} aria-hidden />
            {label}
          </button>
        ))}
      </div>

      <Field label="Description" htmlFor={`${id}-description`} required error={errors.description?.message}>
        <textarea
          id={`${id}-description`}
          className="input"
          rows={2}
          placeholder="What happened"
          aria-invalid={Boolean(errors.description)}
          {...register("description")}
        />
      </Field>

      <div className="log-row">
        <Field label="When it happened" htmlFor={`${id}-when`} required error={errors.occurred_at?.message}>
          <input
            id={`${id}-when`}
            type="datetime-local"
            className="input"
            max={now}
            aria-invalid={Boolean(errors.occurred_at)}
            {...register("occurred_at")}
          />
        </Field>
        <Field label="Follow-up date" htmlFor={`${id}-follow`} error={errors.follow_up_date?.message}>
          <input id={`${id}-follow`} type="date" className="input" {...register("follow_up_date")} />
        </Field>
      </div>

      {followUp && (
        <label className="check-label">
          <input type="checkbox" {...register("done")} /> Done
        </label>
      )}

      <div className="log-actions">
        {editing && (
          <button type="button" className="btn btn-secondary" onClick={onDone}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn" disabled={isSubmitting}>
          {editing ? "Save activity" : "Log activity"}
        </button>
      </div>
    </form>
  );
}
