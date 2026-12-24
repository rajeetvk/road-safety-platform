/** Text for the user, from whatever was thrown. */
export const errorMessage = (reason: unknown): string =>
  reason instanceof Error ? reason.message : 'Something went wrong';
