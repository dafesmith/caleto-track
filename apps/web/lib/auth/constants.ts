export const PASSWORD_RESET_TOKEN_EXPIRY = 1 * 60 * 60; // 1 hour

export const MAX_LOGIN_ATTEMPTS = 10;

// Caleto: a lock from too many wrong passwords ends by itself after this
// long, so a stranger can't lock someone out for good.
export const LOGIN_LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export const EMAIL_OTP_EXPIRY_IN = 5 * 60; // 5 minutes
