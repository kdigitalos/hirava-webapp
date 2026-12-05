/** Client security requirement: sign out after 15 minutes without user activity. */
export const SESSION_IDLE_SECONDS = 15 * 60;
/** Warn this long before the idle sign-out so the user can stay signed in. */
export const SESSION_IDLE_WARNING_SECONDS = 2 * 60;
