import { ServerDownError, errorMessage } from "../lib/api";

// A page's message when its data didn't load. When the server is down, the
// banner at the top already says so, so this shows nothing.
export function LoadError({ error }: { error: unknown }) {
  if (!error || error instanceof ServerDownError) return null;
  return (
    <p className="form-error" role="alert">
      {errorMessage(error)}
    </p>
  );
}
