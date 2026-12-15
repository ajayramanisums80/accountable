import { useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ApiError, errorMessage } from "../../lib/api";
import { Dialog } from "../../components/Dialog";
import { Field, FormError } from "../../components/Field";
import { toast } from "../../components/Toasts";
import { useOrganizationChanges, useOrganizations, type Organization } from "./api";

// The same rule as the backend: acme.com or https://acme.com.
export const WEBSITE = /^(https?:\/\/)?([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(:\d{1,5})?([/?#]\S*)?$/i;

const schema = z.object({
  name: z.string().trim().min(1, "Enter a name"),
  website: z
    .string()
    .trim()
    .refine((value) => value === "" || WEBSITE.test(value), "Enter a web address such as acme.com"),
  industry: z.string(),
  notes: z.string(),
});

type Values = z.infer<typeof schema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organization?: Organization;
  onSaved?: (organization: Organization) => void;
};

export function OrganizationForm({ open, onOpenChange, organization, onSaved }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={organization ? "Edit organization" : "New organization"}>
      {open && (
        <OrganizationFormBody organization={organization} onClose={() => onOpenChange(false)} onSaved={onSaved} />
      )}
    </Dialog>
  );
}

function OrganizationFormBody({
  organization,
  onClose,
  onSaved,
}: {
  organization?: Organization;
  onClose: () => void;
  onSaved?: (organization: Organization) => void;
}) {
  const id = useId();
  const organizations = useOrganizations();
  const { save } = useOrganizationChanges();
  const [formError, setFormError] = useState<string | null>(null);
  const industries = useMemo(() => {
    const names = (organizations.data ?? []).map((o) => o.industry).filter((i): i is string => Boolean(i));
    return [...new Set(names)].sort((a, b) => a.localeCompare(b));
  }, [organizations.data]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: organization?.name ?? "",
      website: organization?.website ?? "",
      industry: organization?.industry ?? "",
      notes: organization?.notes ?? "",
    },
  });

  async function submit(values: Values) {
    setFormError(null);
    const body = {
      name: values.name.trim(),
      website: values.website.trim() || null,
      industry: values.industry.trim() || null,
      notes: values.notes.trim() || null,
    };
    try {
      const saved = await save.mutateAsync({ id: organization?.id, body });
      toast("Organization saved");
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
    <form onSubmit={handleSubmit(submit)} noValidate aria-label="Organization">
      <FormError>{formError}</FormError>
      <div className="form-grid">
        <Field label="Name" htmlFor={`${id}-name`} required error={errors.name?.message} wide>
          <input id={`${id}-name`} className="input" aria-invalid={Boolean(errors.name)} {...register("name")} />
        </Field>
        <Field label="Website" htmlFor={`${id}-website`} error={errors.website?.message}>
          <input
            id={`${id}-website`}
            className="input"
            placeholder="acme.com"
            aria-invalid={Boolean(errors.website)}
            {...register("website")}
          />
        </Field>
        <Field label="Industry" htmlFor={`${id}-industry`}>
          <input id={`${id}-industry`} className="input" list={`${id}-industries`} {...register("industry")} />
          <datalist id={`${id}-industries`} data-testid="industry-options">
            {industries.map((industry) => (
              <option key={industry} value={industry} />
            ))}
          </datalist>
        </Field>
        <Field label="Notes" htmlFor={`${id}-notes`} wide>
          <textarea id={`${id}-notes`} className="input" rows={3} {...register("notes")} />
        </Field>
      </div>
      <div className="dialog-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn" disabled={isSubmitting}>
          Save organization
        </button>
      </div>
    </form>
  );
}
