import { Location } from '@angular/common';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NavigationService } from './navigation.service';

@Component({ template: '' })
class PageComponent { }

describe('NavigationService', () => {
    let nav: NavigationService;
    let router: Router;

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideRouter([{ path: '**', component: PageComponent }])] });
        router = TestBed.inject(Router);
        nav = TestBed.inject(NavigationService);
    });

    it('leaves the player with "back", so the page keeps its scroll position', async () => {
        await router.navigateByUrl('/series/dark');
        const back = vi.spyOn(TestBed.inject(Location), 'back');
        nav.watch('e1');
        await vi.waitFor(() => expect(router.url).toBe('/watch/e1'));
        nav.leavePlayer('dark');
        expect(back).toHaveBeenCalledTimes(1);
    });

    it('opened by a link: goes to the series of an episode, else to the dashboard', async () => {
        await router.navigateByUrl('/watch/e1');
        nav.leavePlayer('dark');
        await vi.waitFor(() => expect(router.url).toBe('/series/dark'));

        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideRouter([{ path: '**', component: PageComponent }])] });
        router = TestBed.inject(Router);
        nav = TestBed.inject(NavigationService);
        await router.navigateByUrl('/watch/f1');
        nav.leavePlayer(null);
        await vi.waitFor(() => expect(router.url).toBe('/dashboard'));
    });

    it('after the next episode, still returns to the page it was opened on', async () => {
        await router.navigateByUrl('/films');
        await router.navigateByUrl('/watch/e1');
        nav.watchNext('e2');
        await vi.waitFor(() => expect(router.url).toBe('/watch/e2'));
        nav.leavePlayer('dark');
        await vi.waitFor(() => expect(router.url).toBe('/films'));
    });
});
