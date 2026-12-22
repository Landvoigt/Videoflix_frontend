import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { NavigationError, TitleStrategy, provideRouter, withInMemoryScrolling, withNavigationErrorHandler } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { AppTitleStrategy } from './services/title.strategy';
import { authInterceptor } from './interceptors/auth.interceptor';
import { SettingsService } from './services/settings.service';

/** A page that is loaded on demand is missing: there is a new version, so open the address with that one. */
function reloadAfterRelease({ error, url }: NavigationError): void {
  if (/dynamically imported module|module script failed/i.test(String((error as Error)?.message))) window.location.assign(url);
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes, withInMemoryScrolling({
      anchorScrolling: 'enabled',
      scrollPositionRestoration: 'enabled'
    }), withNavigationErrorHandler(reloadAfterRelease)),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    // applies the saved settings (e.g. a still background) on every page from the start
    provideAppInitializer(() => void inject(SettingsService)),
  ]
};
