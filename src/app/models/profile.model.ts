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

export const ProfileImages: string[] = Array.from(
    { length: 18 },
    (_, i) => `/assets/img/profile-images/profile_${i + 1}.png`
);
