import { groupByCategory, TRENDING_KEY } from './catalog';

const item = (id: string, ...categories: string[]) => ({ id, categories });
const categories = [
    { key: 'action', name: 'Action' },
    { key: 'drama', name: 'Drama' },
    { key: 'empty', name: 'Empty' },
];

describe('groupByCategory', () => {
    it('puts items without a category into "Trending" first', () => {
        const sections = groupByCategory([item('a'), item('b', 'action')], categories);
        expect(sections[0].key).toBe(TRENDING_KEY);
        expect(sections[0].title).toBe('Trending');
        expect(sections[0].items.map((i) => i.id)).toEqual(['a']);
    });

    it('keeps the category order and leaves out empty categories', () => {
        const sections = groupByCategory([item('a', 'drama'), item('b', 'action')], categories);
        expect(sections.map((s) => s.key)).toEqual(['action', 'drama']);
    });

    it('shows an item in every category it belongs to', () => {
        const sections = groupByCategory([item('a', 'action', 'drama')], categories);
        expect(sections.map((s) => [s.key, s.items.length])).toEqual([['action', 1], ['drama', 1]]);
    });

    it('returns no sections without items', () => {
        expect(groupByCategory([], categories)).toEqual([]);
    });
});
