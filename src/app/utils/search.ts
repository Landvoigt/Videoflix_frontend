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

/** How well an item matches: 0 = title starts with the words, 1 = all in the title, 2 = elsewhere, null = no match. */
function rank(item: Searchable, words: string[], categoryNames: Record<string, string>): number | null {
    const title = normalize(item.title);
    if (title.startsWith(words.join(' '))) return 0;
    if (words.every((word) => title.includes(word))) return 1;

    const categories = item.categories.map((key) => categoryNames[key] ?? key);
    const text = normalize([item.title, item.description, item.release_year ?? '', ...categories].join(' '));
    return words.every((word) => text.includes(word)) ? 2 : null;
}

/** Items that contain every word of the query in title, description, category or year, best matches first. */
export function search<T extends Searchable>(items: T[], query: string, categoryNames: Record<string, string> = {}): T[] {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    if (!words.length) return [];

    return items
        .map((item) => ({ item, rank: rank(item, words, categoryNames) }))
        .filter((match): match is { item: T; rank: number } => match.rank !== null)
        .sort((a, b) => a.rank - b.rank)
        .map((match) => match.item);
}
