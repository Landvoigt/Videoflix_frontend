/** Viewer profile of an account (backend `ProfileSerializer`). */
export class Profile {
    id?: number;
    name: string;
    avatar_id: number;
    language: string;
    created_at?: string;

    constructor(name: string, avatar_id: number, language: string = 'en', id?: number) {
        this.name = name;
        this.avatar_id = avatar_id;
        this.language = language;
        if (id) {
            this.id = id;
        }
    }
}

/** Profile pictures; a profile stores the index, so new ones are only added at the end. */
export const ProfileImages: string[] = Array.from(
    { length: 18 },
    (_, i) => `/assets/img/profile-images/profile_${i + 1}.webp`
);

/** Picture of a profile; a neutral one if its number is unknown (e.g. pictures were removed). */
export function profileImage(avatarId: number | undefined): string {
    return ProfileImages[avatarId ?? -1] ?? '/assets/svg/default_avatar.svg';
}

/** Languages to choose from in the profile dialog. */
export const ProfileLanguages: readonly { code: string; label: string }[] = [
    { code: 'en', label: 'English' },
    { code: 'de', label: 'Deutsch' },
    { code: 'fr', label: 'Français' },
    { code: 'it', label: 'Italiano' },
    { code: 'es', label: 'Español' },
];
