/** What films and series have in common for the search. */
export interface Searchable {
    title: string;
    description: string;
    release_year: number | null;
    categories: string[];
}

/** Lower case without accents, so "muller" finds "Müller". */
function normalize(text: string): string {
    return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Items that contain every word of the query in title, description, category or year.
 * Matches in the title come first, titles starting with the query before those.
 */
export function search<T extends Searchable>(items: T[], query: string, categoryNames: Record<string, string> = {}): T[] {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const phrase = words.join(' ');

    return items
        .map((item) => {
            const title = normalize(item.title);
            const rest = normalize([item.description, item.release_year ?? '', ...item.categories.map((key) => categoryNames[key] ?? key)].join(' '));
            if (!words.every((word) => title.includes(word) || rest.includes(word))) return null;
            const rank = title.startsWith(phrase) ? 0 : words.every((word) => title.includes(word)) ? 1 : 2;
            return { item, rank };
        })
        .filter((match) => match !== null)
        .sort((a, b) => a.rank - b.rank)
        .map((match) => match.item);
}
