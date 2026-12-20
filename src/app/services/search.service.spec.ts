import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NavigationService } from './navigation.service';
import { SearchService } from './search.service';

@Component({ template: '' })
class PageComponent { }

describe('SearchService', () => {
    let search: SearchService;
    let router: Router;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            providers: [provideZonelessChangeDetection(), provideRouter([{ path: '**', component: PageComponent }])],
        });
        router = TestBed.inject(Router);
        search = TestBed.inject(SearchService);
        await router.navigateByUrl('/films');
    });

    it('opens the result page and goes back to where it was started', async () => {
        search.open();
        await vi.waitFor(() => expect(search.active()).toBe(true));
        search.setQuery('lake ');
        await vi.waitFor(() => expect(router.url).toBe('/search?q=lake'));
        expect(search.query()).toBe('lake ');

        search.cancel();
        await vi.waitFor(() => expect(router.url).toBe('/films'));
        expect([search.active(), search.query()]).toEqual([false, '']);
    });

    it('takes the query from the address', async () => {
        await router.navigateByUrl('/search?q=snow');
        expect([search.active(), search.query()]).toEqual([true, 'snow']);
    });

    it('is over once a result was opened, also after leaving the player', async () => {
        await router.navigateByUrl('/search?q=snow');
        await router.navigateByUrl('/watch/snow-line');
        expect(search.active()).toBe(false);
        TestBed.inject(NavigationService).leavePlayer(null);
        await vi.waitFor(() => expect(router.url).toBe('/films'));
    });
});
