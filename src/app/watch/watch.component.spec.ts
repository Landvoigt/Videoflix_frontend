import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../environments/environment';
import { Profile } from '../models';
import { ProfileService } from '../services/profile.service';
import { VolumeService } from '../services/volume.service';
import { SettingsService } from '../services/settings.service';
import { WatchComponent } from './watch.component';

const API = environment.API_BASE_URL;
const progressOf = (key: string) => `${API}/profiles/1/progress/${key}/`;
const episode = (n: number) => ({ key: `e${n}`, title: `Episode ${n}`, series: 'show', season_number: 1, episode_number: n, hls_url: `/e${n}.m3u8` });

/** Stands in for the video.js player: remembers the position, lets tests fire events. */
class FakePlayer {
    time = 0;
    isPaused = false;
    readonly handlers: Record<string, () => void> = {};
    readonly src = vi.fn();
    readonly play = vi.fn(() => Promise.resolve());
    readonly dispose = vi.fn();
    on(event: string, handler: () => void) { this.handlers[event] = handler; }
    one(event: string, handler: () => void) { this.on(event, handler); }
    level = 1;
    isMuted = false;
    ready(handler: () => void) { handler(); }
    el() { return document.createElement('div'); }
    volume(value?: number) { return value === undefined ? this.level : this.level = value; }
    muted(value?: boolean) { return value === undefined ? this.isMuted : this.isMuted = value; }
    readyState() { return 1; }
    pause() { this.isPaused = true; }
    paused() { return this.isPaused; }
    currentTime(value?: number) { return value === undefined ? this.time : this.time = value; }
}

describe('WatchComponent', () => {
    let fixture: ComponentFixture<WatchComponent>;
    let component: WatchComponent;
    let http: HttpTestingController;
    let player: FakePlayer;
    let navigate: ReturnType<typeof vi.fn>;
    const params = new BehaviorSubject(convertToParamMap({ key: 'e1' }));

    beforeEach(() => {
        vi.useFakeTimers();
        localStorage.clear();
        params.next(convertToParamMap({ key: 'e1' }));
        player = new FakePlayer();
        vi.spyOn(WatchComponent.prototype as unknown as { newPlayer: () => unknown }, 'newPlayer').mockReturnValue(player);
        TestBed.configureTestingModule({
            providers: [
                provideZonelessChangeDetection(), provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
                { provide: ActivatedRoute, useValue: { paramMap: params } },
            ],
        });
        navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true) as unknown as typeof navigate;
        http = TestBed.inject(HttpTestingController);
        TestBed.inject(ProfileService).setProfile(new Profile('A', 0, 'en', 1));
        fixture = TestBed.createComponent(WatchComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
        http.expectOne(`${API}/videos/e1/`).flush(episode(1));
        http.expectOne(`${API}/series/show/`).flush({ key: 'show', title: 'Show', episodes: [episode(1), episode(2)] });
    });

    afterEach(() => {
        fixture.destroy();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('resumes at the saved position', () => {
        http.expectOne(progressOf('e1')).flush({ position: 300, completed: false });
        expect(player.time).toBe(300);
    });

    it('saves nothing before the old position is known, then at most every 10 seconds', () => {
        player.time = 2;
        player.handlers['timeupdate']();
        http.expectOne(progressOf('e1')).flush(null, { status: 404, statusText: 'Not Found' });

        for (const time of [3, 4, 5]) {
            player.time = time;
            player.handlers['timeupdate']();
        }
        const save = http.expectOne(progressOf('e1'));
        expect([save.request.method, save.request.body]).toEqual(['PUT', { position: 3 }]);
    });

    it('starts the next episode after the countdown, in the same player', () => {
        http.expectOne(progressOf('e1')).flush(null, { status: 404, statusText: 'Not Found' });
        player.handlers['ended']();
        expect(component.countdown()).toBe(component.NEXT_COUNTDOWN);
        vi.advanceTimersByTime(component.NEXT_COUNTDOWN * 1000);
        expect(JSON.stringify(navigate.mock.lastCall)).toContain('e2');

        params.next(convertToParamMap({ key: 'e2' }));
        http.expectOne(`${API}/videos/e2/`).flush(episode(2));
        expect(player.src).toHaveBeenCalledWith(expect.objectContaining({ src: '/e2.m3u8' }));
        expect(component.nextEpisode()).toBeNull();
    });

    it('keeps the chosen volume for the next player', () => {
        player.level = 0.5;
        player.handlers['volumechange']();
        const next = new FakePlayer();
        TestBed.inject(VolumeService).connect(next as never);
        expect([next.level, next.isMuted]).toEqual([0.5, false]);
    });

    it('treats volume 0 as muted and remembers the volume before', () => {
        player.level = 0.3;
        player.handlers['volumechange']();
        player.level = 0;
        player.handlers['volumechange']();
        const next = new FakePlayer();
        TestBed.inject(VolumeService).connect(next as never);
        expect([next.level, next.isMuted]).toEqual([0.3, true]);
    });

    it('does not count down when autoplay is turned off', () => {
        http.expectOne(progressOf('e1')).flush(null, { status: 404, statusText: 'Not Found' });
        TestBed.inject(SettingsService).setAutoplayNext(false);
        player.handlers['ended']();
        expect(component.countdown()).toBeNull();
        expect(component.nextEpisode()?.key).toBe('e2'); // the button in the overlay stays
    });

    it('stays when the countdown is cancelled', () => {
        player.handlers['ended']();
        component.cancelCountdown();
        vi.advanceTimersByTime(20000);
        expect(navigate).not.toHaveBeenCalled();
    });
});
