/** Letters of any alphabet with spaces, hyphens, apostrophes and dots (Jürgen, Jean-Pierre, O'Brien). */
export const NameRegex: RegExp = /^[\p{L}\p{M}\s.'’-]+$/u;
export const EmailRegex: RegExp = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const PasswordRegex: RegExp = /^(?=[^A-Z]*[A-Z])(?=[^a-z]*[a-z])(?=\D*\d).{8,}$/;
/** Same rule as the backend: 3-30 letters, digits, dot, underscore or hyphen. */
export const UsernameRegex: RegExp = /^[A-Za-z0-9._-]{3,30}$/;
