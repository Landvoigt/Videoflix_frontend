import { NameRegex } from './regex';

describe('NameRegex', () => {
    it.each(['Jürgen', 'Jean-Pierre', "O'Brien", 'O’Brien', 'Müller', 'J. R.', 'Łukasz', 'Анна'])('accepts %s', (name) => {
        expect(NameRegex.test(name)).toBe(true);
    });

    it.each(['', 'R2D2', 'a@b', '<b>'])('rejects "%s"', (name) => {
        expect(NameRegex.test(name)).toBe(false);
    });
});
