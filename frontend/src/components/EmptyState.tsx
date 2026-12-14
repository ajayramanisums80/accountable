import type { ReactNode } from "react";

export function EmptyState({ children, testId = "empty-state" }: { children: ReactNode; testId?: string }) {
  return (
    <div className="empty" data-testid={testId}>
      <p>{children}</p>
    </div>
  );
}
