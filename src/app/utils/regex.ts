export const NameRegex: RegExp = /^[a-zA-Z\s]+$/;
export const EmailRegex: RegExp = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const PasswordRegex: RegExp = /^(?=[^A-Z]*[A-Z])(?=[^a-z]*[a-z])(?=\D*\d).{8,}$/;
export const CompanyNameRegex: RegExp = /^[a-zA-Z0-9\s\.\'\-]+$/;
/** Same rule as the backend: 3-30 letters, digits, dot, underscore or hyphen. */
export const UsernameRegex: RegExp = /^[A-Za-z0-9._-]{3,30}$/;
