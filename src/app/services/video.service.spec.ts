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
        http.expectOne(`${PROFILE(1)}/continue-watching/`).flush([]);
    });

    it('reloads "continue watching" only after the position was saved', () => {
        service.saveProgress(1, 'film', 100);
        service.refreshContinueWatching();
        http.expectNone(`${PROFILE(1)}/continue-watching/`);

        http.expectOne(`${PROFILE(1)}/progress/film/`).flush({});
        http.expectOne(`${PROFILE(1)}/continue-watching/`).flush([{ position: 100 }]);
        expect(service.continueWatching()[0].position).toBe(100);
    });

    it('ignores a late watchlist of the previous profile', () => {
        service.loadWatchlist(1);
        const late = http.expectOne(`${PROFILE(1)}/watchlist/`);
        profiles.setProfile(new Profile('B', 0, 'en', 2));
        http.expectOne(`${PROFILE(2)}/watchlist/`).flush([{ key: 'b' }]);
        late.flush([{ key: 'a' }]);
        expect([...service.watchlistKeys()]).toEqual(['b']);
    });
});
