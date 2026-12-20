import { Injectable, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { NavigationService } from './navigation.service';

const SEARCH_PAGE = '/search';

/**
 * Search: typed into the navbar, results on their own page (`/search?q=…`).
 * Leaving that page in any way (cancel, opening a result, another section) ends the search.
 */
@Injectable({
  providedIn: 'root'
})
export class SearchService {
  private readonly router = inject(Router);
  private readonly nav = inject(NavigationService);

  /** The search page is open, the navbar shows the input. */
  readonly active = signal(false);
  readonly query = signal('');

  constructor() {
    this.onNavigated(this.router.url);
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event) => this.onNavigated(event.urlAfterRedirects));
  }

  open(): void {
    this.router.navigate([SEARCH_PAGE]);
  }

  /** Keeps the query in the address, so a reload shows the same results. */
  setQuery(query: string): void {
    this.query.set(query);
    this.router.navigate([SEARCH_PAGE], { queryParams: { q: query.trim() || null }, replaceUrl: true });
  }

  /** Ends the search, back to the page where it was started. */
  cancel(): void {
    this.nav.leaveSearch();
  }

  private onNavigated(url: string): void {
    const tree = this.router.parseUrl(url);
    const active = tree.root.children['primary']?.segments[0]?.path === SEARCH_PAGE.slice(1);
    // only when the search starts: while typing, the input is ahead of the address
    if (active !== this.active()) this.query.set(active ? tree.queryParams['q'] ?? '' : '');
    this.active.set(active);
  }
}
