/**
 * The arms of a read, in the one order: pending, forbidden, error, ready. Every data view has them, and
 * two of the orders matter: forbidden comes before error, so a 403 never reads as "something went wrong",
 * and empty (which only the page can define) comes last, so a skeleton never flashes into an empty state.
 * Pages ask `queryArm` instead of testing isPending and isError themselves, and share the two default
 * states below; each page still renders its own loading skeleton and its own ready view.
 */
import type { ReactNode } from 'react';
import { isForbidden } from '../app/model/mutations';
import { Button, EmptyState, type EmptyStateProps } from '../index';

export type QueryArm = 'pending' | 'forbidden' | 'error' | 'ready';

export const queryArm = (query: { isPending: boolean; isError: boolean; error: unknown }): QueryArm => {
  if (query.isPending) return 'pending';
  if (!query.isError) return 'ready';
  return isForbidden(query.error) ? 'forbidden' : 'error';
};

interface ArmProps {
  /** What could not be read, as a noun phrase: "records", "this record". */
  what: string;
  headingLevel?: EmptyStateProps['headingLevel'];
}

/** The read failed (not a 403): say so, say nothing was lost, and offer the way out. */
export function LoadFailed({ what, onRetry, action, headingLevel }: ArmProps & { onRetry?: () => void; action?: ReactNode }) {
  const retry =
    onRetry === undefined ? undefined : (
      <Button variant="secondary" onClick={onRetry}>
        Retry
      </Button>
    );
  return (
    <EmptyState
      reason="error"
      {...(headingLevel ? { headingLevel } : {})}
      title={`Couldn’t load ${what}`}
      description="The server didn’t answer as expected. Nothing was lost."
      {...(action ?? retry ? { action: action ?? retry } : {})}
    />
  );
}

/** A 403: this person may not see it. No retry: asking again gets the same answer. */
export function NoAccess({ what, headingLevel }: ArmProps) {
  return <EmptyState reason="error" {...(headingLevel ? { headingLevel } : {})} title={`You don’t have access to ${what}`} description="Ask a workspace admin if you need it." />;
}
