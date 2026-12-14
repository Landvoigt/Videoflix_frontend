export class Profile {
    id?: number;
    user?: any;
    name: string;
    description?: string;
    avatar_id: number;
    active?: boolean;
    language: string;
    created_at?: any;
    view_list?: string[];
    liked_list?: string[];

    constructor(name: string, avatar_id: number, language: string = 'eng', id?: number) {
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
