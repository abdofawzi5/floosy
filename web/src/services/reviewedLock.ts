// The database refuses to change a reviewed transaction (migration 034): SQLSTATE P0001, hint 'transaction_reviewed'.
// unwrap() keeps only the message, so that is what is matched.
const LOCK_MESSAGE = 'transaction is reviewed';

export const isReviewedLock = (e: unknown): boolean => e instanceof Error && e.message.includes(LOCK_MESSAGE);
