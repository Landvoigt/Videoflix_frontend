import { FormControl } from "@angular/forms";

/** Logged-in account (backend `UserSerializer`). */
export interface User {
    id: number;
    email: string;
    username: string;
    first_name: string;
    last_name: string;
    created_at: string;
}

/** Response of login / password change. */
export interface Session {
    access: string;
    user: User;
}

export interface RegisterFormModel {
    email: FormControl<string | null>;
    username: FormControl<string | null>;
    password: FormControl<string | null>;
    confirmPassword: FormControl<string | null>;
}

export interface LoginFormModel {
    identifier: FormControl<string | null>;
    password: FormControl<string | null>;
}

export interface SendMailFormModel {
    email: FormControl<string | null>;
}

export interface ResetPasswordFormModel {
    password: FormControl<string | null>;
    confirmPassword: FormControl<string | null>;
}

export interface UpdateUsernameFormModel {
    username: FormControl<string | null>;
}
