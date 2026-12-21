import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Profile } from '../models';
import { ProfileService } from './profile.service';
import { VideoService } from './video.service';

const PROFILE = (id: number) => `${environment.API_BASE_URL}/profiles/${id}`;

describe('VideoService', () => {
    let service: VideoService;
    let profiles: ProfileService;
    let http: HttpTestingController;

    beforeEach(() => {
        localStorage.clear();
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()] });
        service = TestBed.inject(VideoService);
        profiles = TestBed.inject(ProfileService);
        http = TestBed.inject(HttpTestingController);
        profiles.setProfile(new Profile('A', 0, 'en', 1));
        http.expectOne(`${PROFILE(1)}/watchlist/`).flush([]);
    });

    afterEach(() => http.verify());

    it('ignores a late watchlist of the previous profile', () => {
        service.loadWatchlist(1);
        const late = http.expectOne(`${PROFILE(1)}/watchlist/`);
        profiles.setProfile(new Profile('B', 0, 'en', 2));
        http.expectOne(`${PROFILE(2)}/watchlist/`).flush([{ key: 'b' }]);
        late.flush([{ key: 'a' }]);
        expect([...service.watchlistKeys()]).toEqual(['b']);
    });

    it('refreshes old films in the background and keeps them if that fails', () => {
        const FILMS = `${environment.API_BASE_URL}/videos/`;
        const now = vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
        service.refreshOldFilms();
        http.expectNone(FILMS); // nothing loaded yet, or it failed
        service.fetchFilms();
        http.expectOne(FILMS).flush([{ key: 'old' }]);
        service.refreshOldFilms();
        http.expectNone(FILMS); // still fresh

        now.mockReturnValue(1_000_000 + 2 * 60 * 60 * 1000);
        service.refreshOldFilms();
        http.expectOne(FILMS).flush(null, { status: 500, statusText: 'Server Error' });
        expect(service.films().map(({ key }) => key)).toEqual(['old']);
        expect(service.loadFailed()).toBe(false);

        service.fetchFilms();
        http.expectOne(FILMS).flush([{ key: 'new' }]);
        expect(service.films().map(({ key }) => key)).toEqual(['new']);
        now.mockRestore();
    });
});
