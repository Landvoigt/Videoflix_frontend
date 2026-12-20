import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { ContinueWatchingItem } from '../interfaces';
import { Profile } from '../models';
import { AlertService } from './alert.service';
import { ProfileService } from './profile.service';
import { ProgressService } from './progress.service';

const API = environment.API_BASE_URL;
const PROFILE = `${API}/profiles/1`;
const CONTINUE = `${PROFILE}/continue-watching/`;
const progressOf = (key: string) => `${PROFILE}/progress/${key}/`;
const item = (key: string, series: string | null = null) => ({ video: { key, series }, position: 60 }) as ContinueWatchingItem;

describe('ProgressService', () => {
    let service: ProgressService;
    let http: HttpTestingController;
    let undo: (() => void) | undefined;

    beforeEach(() => {
        localStorage.clear();
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()] });
        service = TestBed.inject(ProgressService);
        http = TestBed.inject(HttpTestingController);
        TestBed.inject(AlertService).getAlert().subscribe((alert) => undo = alert?.action?.run);
        TestBed.inject(ProfileService).setProfile(new Profile('A', 0, 'en', 1));
        http.expectOne(CONTINUE).flush([item('film'), item('e2', 'show')]);
    });

    afterEach(() => http.verify());

    it('reloads "continue watching" only after the position was saved', () => {
        service.save('film', 100);
        service.refresh();
        http.expectNone(CONTINUE);

        http.expectOne(progressOf('film')).flush({ position: 100, completed: false });
        http.expectOne(CONTINUE).flush([{ position: 100 }]);
        expect(service.continueWatching()[0].position).toBe(100);
    });

    it('knows what was watched; a missing position is not an error', () => {
        service.load(['film', 'other']);
        http.expectOne(progressOf('film')).flush({ position: 90, completed: true });
        http.expectOne(progressOf('other')).flush(null, { status: 404, statusText: 'Not Found' });
        expect(service.isWatched('film')).toBe(true);
        expect(service.isWatched('other')).toBe(false);

        service.load(['film', 'other']); // known by now: no requests
    });

    it('removes all positions of a series and restores them oldest first', () => {
        service.remove(service.continueWatching()[1], 'Show');
        expect(service.continueWatching().map(({ video }) => video.key)).toEqual(['film']);

        http.expectOne(`${API}/series/show/`).flush({ episodes: [{ key: 'e1' }, { key: 'e2' }, { key: 'e3' }] });
        http.expectOne(progressOf('e1')).flush({ position: 500, completed: true, updated_at: '2026-01-02' });
        http.expectOne(progressOf('e2')).flush({ position: 60, completed: false, updated_at: '2026-01-01' });
        http.expectOne(progressOf('e3')).flush(null, { status: 404, statusText: 'Not Found' });
        for (const key of ['e1', 'e2']) {
            http.expectOne({ method: 'DELETE', url: progressOf(key) }).flush(null);
        }

        undo!();
        const first = http.expectOne(progressOf('e2'));
        expect([first.request.method, first.request.body]).toEqual(['PUT', { position: 60 }]);
        http.expectNone(progressOf('e1'));
        first.flush({ position: 60, completed: false });
        http.expectOne(progressOf('e1')).flush({ position: 500, completed: true });
        http.expectOne(CONTINUE).flush([item('film'), item('e2', 'show')]);
        expect(service.continueWatching().length).toBe(2);
    });

    it('brings the entry back if removing fails', () => {
        service.remove(service.continueWatching()[0], 'Film');
        http.expectOne(progressOf('film')).flush(null, { status: 500, statusText: 'Server Error' });
        http.expectOne(CONTINUE).flush([item('film'), item('e2', 'show')]);
        expect(service.continueWatching().length).toBe(2);
    });
});
