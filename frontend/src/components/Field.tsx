import type { ReactNode } from "react";

// A labelled form field with a required mark and its error underneath.
type Props = {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
  wide?: boolean;
};

export function Field({ label, htmlFor, required, error, hint, children, wide }: Props) {
  return (
    <div className={wide ? "field field-wide" : "field"}>
      <label htmlFor={htmlFor} className="field-label">
        {label}
        {required && (
          <span className="required" aria-hidden>
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && <div className="field-hint">{hint}</div>}
      {error && (
        <div className="field-error" id={`${htmlFor}-error`} role="alert">
          {error}
        </div>
      )}
    </div>
  );
}

// A short message at the top of a form, for errors that aren't about one field.
export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <div className="form-error" role="alert">
      {children}
    </div>
  );
}
