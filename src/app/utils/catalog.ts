/** Something that can be sorted into categories (film or series). */
export interface Categorized {
    categories: string[];
}

export interface CatalogSection<T> {
    key: string;
    title: string;
    items: T[];
}

export const TRENDING_KEY = 'trending';
export const TRENDING_TITLE = 'Trending';

/**
 * Sections for a catalog page: first "Trending" with all items without a category,
 * then one section per category (in the given order). Empty sections are left out;
 * an item with several categories appears in each of them.
 */
export function groupByCategory<T extends Categorized>(
    items: T[],
    categories: { key: string; name: string }[]
): CatalogSection<T>[] {
    const trending = items.filter((item) => item.categories.length === 0);
    const sections: CatalogSection<T>[] = [{ key: TRENDING_KEY, title: TRENDING_TITLE, items: trending }];

    for (const category of categories) {
        sections.push({
            key: category.key,
            title: category.name,
            items: items.filter((item) => item.categories.includes(category.key)),
        });
    }
    return sections.filter((section) => section.items.length > 0);
}
