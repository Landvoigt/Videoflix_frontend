import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Video } from '../interfaces';
import { TilePreviewService } from './tile-preview.service';
import { SettingsService } from './settings.service';

@Component({ template: '' })
class PageComponent { }

describe('TilePreviewService', () => {
    let preview: TilePreviewService;
    const video = { key: 'film' } as Video;
    const tile = document.createElement('div');

    beforeEach(() => {
        vi.useFakeTimers();
        localStorage.clear();
        vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false } as MediaQueryList); // a device with a mouse
        document.body.append(tile);
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideRouter([{ path: '**', component: PageComponent }])] });
        preview = TestBed.inject(TilePreviewService);
    });

    afterEach(() => {
        tile.remove();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    const open = () => {
        preview.enterTile(video, tile);
        vi.advanceTimersByTime(preview.OPEN_DELAY);
    };

    it('opens only after resting on the tile', () => {
        preview.enterTile(video, tile);
        vi.advanceTimersByTime(preview.OPEN_DELAY - 1);
        expect(preview.video()).toBeNull();
        vi.advanceTimersByTime(1);
        expect(preview.video()).toBe(video);
    });

    it('stays open while the pointer moves from the tile onto the card', () => {
        open();
        preview.leaveTile();
        preview.enterCard();
        vi.advanceTimersByTime(1000);
        expect(preview.video()).toBe(video);
        preview.leaveCard();
        vi.advanceTimersByTime(preview.CLOSE_DELAY);
        expect(preview.video()).toBeNull();
    });

    it('closes when the page scrolls, but not when its own description scrolls', () => {
        open();
        const card = document.createElement('div');
        card.setAttribute('data-tile-preview', '');
        const description = card.appendChild(document.createElement('div'));
        document.body.append(card);
        description.dispatchEvent(new Event('scroll'));
        expect(preview.video()).toBe(video);

        document.dispatchEvent(new Event('scroll'));
        expect(preview.video()).toBeNull();
        card.remove();
    });

    it('stays closed when previews are turned off', () => {
        TestBed.inject(SettingsService).setTilePreview('off');
        open();
        expect(preview.video()).toBeNull();
    });

    it('does not open for a tile that is gone meanwhile', () => {
        preview.enterTile(video, tile);
        tile.remove();
        vi.advanceTimersByTime(preview.OPEN_DELAY);
        expect(preview.video()).toBeNull();
    });

    it('closes when another page opens', async () => {
        open();
        vi.useRealTimers();
        await TestBed.inject(Router).navigateByUrl('/films');
        expect(preview.video()).toBeNull();
    });
});
