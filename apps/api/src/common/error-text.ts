/**
 * The reason of an error for the log. A failed connection to "localhost" is an
 * AggregateError without a message: the reasons are in its inner errors.
 */
export function errorText(error: unknown): string {
  if (error instanceof AggregateError) return error.errors.map(errorText).join(', ');
  return error instanceof Error ? error.message : String(error);
}
