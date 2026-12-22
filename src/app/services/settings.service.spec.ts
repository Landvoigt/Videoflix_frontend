import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SettingsService } from './settings.service';

describe('SettingsService', () => {
    const create = () => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        return TestBed.inject(SettingsService);
    };

    beforeEach(() => localStorage.clear());
    afterEach(() => document.documentElement.classList.remove('no-motion'));

    it('starts with everything on, previews on the tiles muted', () => {
        const settings = create();
        expect([settings.autoplayNext(), settings.heroPreview(), settings.tilePreview(), settings.backgroundMotion()])
            .toEqual([true, 'sound', 'muted', true]);
    });

    it('keeps the choices for the next visit', () => {
        const settings = create();
        settings.setAutoplayNext(false);
        settings.setHeroPreview('off');
        settings.setTilePreview('sound');
        settings.setBackgroundMotion(false);

        const later = create();
        expect([later.autoplayNext(), later.heroPreview(), later.tilePreview(), later.backgroundMotion()])
            .toEqual([false, 'off', 'sound', false]);
    });

    it('stills the background for the whole page', () => {
        const settings = create();
        settings.setBackgroundMotion(false);
        TestBed.tick();
        expect(document.documentElement.classList.contains('no-motion')).toBe(true);
        settings.setBackgroundMotion(true);
        TestBed.tick();
        expect(document.documentElement.classList.contains('no-motion')).toBe(false);
    });
});
