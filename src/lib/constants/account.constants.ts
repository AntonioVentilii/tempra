/** A handle: 3 to 20 lowercase letters, digits, dots or underscores. Mirrored in the profiles migration. */
export const HANDLE_PATTERN = /^[a-z0-9_.]{3,20}$/;

/** Digits in the sign-in code the e-mail carries (the Supabase e-mail template prints `{{ .Token }}`). */
export const EMAIL_CODE_LENGTH = 6;

/** Longest name a person goes by, as the profiles migration checks it. */
export const DISPLAY_NAME_MAX = 40;
