import { search } from './search';

const item = (title: string, description = '', release_year: number | null = null, categories: string[] = []) => ({ title, description, release_year, categories });
const items = [
    item('Das Boot', 'U-Boot im Krieg', 1981, ['drama']),
    item('Boot Camp', 'Training', 2007),
    item('Amélie', 'Paris', 2001, ['comedy']),
    item('Harbour', 'A boat and a boot', 2020),
];
const titles = (query: string) => search(items, query, { drama: 'Drama', comedy: 'Komödie' }).map((found) => found.title);

describe('search', () => {
    it('ranks title matches before description matches', () => {
        expect(titles('boot')).toEqual(['Boot Camp', 'Das Boot', 'Harbour']);
    });

    it('ignores case and accents', () => expect(titles('AMELIE')).toEqual(['Amélie']));
    it('finds category names and years', () => {
        expect(titles('komodie')).toEqual(['Amélie']);
        expect(titles('1981')).toEqual(['Das Boot']);
    });

    it('needs all words', () => {
        expect(titles('boot 2007')).toEqual(['Boot Camp']);
        expect(titles('boot paris')).toEqual([]);
    });

    it('finds nothing for an empty query', () => expect(titles('  ')).toEqual([]));
});
