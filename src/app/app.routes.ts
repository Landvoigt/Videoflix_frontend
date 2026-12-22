import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { FrontpageComponent } from './frontpage/frontpage.component';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';
import { RegisterSuccessComponent } from './register-success/register-success.component';
import { SendMailComponent } from './send-mail/send-mail.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { VerifyEmailComponent } from './verify-email/verify-email.component';
import { AccountComponent } from './account/account.component';
import { WatchComponent } from './watch/watch.component';
import { SeriesDetailComponent } from './series-detail/series-detail.component';
import { ProfilesComponent } from './profiles/profiles.component';
import { MainpageComponent } from './mainpage/mainpage.component';
import { DashboardComponent } from './mainpage/dashboard/dashboard.component';
import { FilmsComponent } from './mainpage/films/films.component';
import { SeriesComponent } from './mainpage/series/series.component';
import { WatchlistComponent } from './mainpage/watchlist/watchlist.component';
import { SearchComponent } from './mainpage/search/search.component';
import { ErrorPageComponent } from './error-page/error-page.component';
import { SettingsComponent } from './settings/settings.component';
import { AuthService } from './services/auth.service';

const loggedIn = () => inject(AuthService).canActivate();
const loggedOut = () => inject(AuthService).redirectIfLoggedIn();

export const routes: Routes = [
    { path: '', redirectTo: 'welcome', pathMatch: 'full' },

    { path: 'welcome', component: FrontpageComponent },
    { path: 'login', title: 'Log in', component: LoginComponent, canActivate: [loggedOut] },
    { path: 'register', title: 'Register', component: RegisterComponent, canActivate: [loggedOut] },
    { path: 'register_success', title: 'Account created', component: RegisterSuccessComponent, canActivate: [loggedOut] },
    { path: 'send_mail', title: 'Forgot password', component: SendMailComponent, canActivate: [loggedOut] },
    { path: 'resend_verification', title: 'Confirm email', component: SendMailComponent, canActivate: [loggedOut], data: { verification: true } },
    // targets of the links in the backend's emails
    { path: 'verify-email', title: 'Confirm email', component: VerifyEmailComponent },
    { path: 'reset-password', title: 'Reset password', component: ResetPasswordComponent },

    // sections share one frame (navbar, loading screen, footer)
    {
        path: '', component: MainpageComponent, canActivate: [loggedIn], children: [
            { path: 'dashboard', title: 'Dashboard', component: DashboardComponent },
            { path: 'films', title: 'Films', component: FilmsComponent },
            { path: 'series', title: 'Series', component: SeriesComponent },
            { path: 'watchlist', title: 'Watchlist', component: WatchlistComponent },
            { path: 'search', title: 'Search', component: SearchComponent },
        ]
    },
    { path: 'mainpage', redirectTo: 'dashboard' }, // old address

    { path: 'selection', title: 'Profiles', component: ProfilesComponent, canActivate: [loggedIn] },
    { path: 'account', title: 'Account', component: AccountComponent, canActivate: [loggedIn] },
    { path: 'settings', title: 'Settings', component: SettingsComponent, canActivate: [loggedIn] },
    { path: 'series/:key', title: 'Series', component: SeriesDetailComponent, canActivate: [loggedIn] },
    { path: 'watch/:key', title: 'Player', component: WatchComponent, canActivate: [loggedIn] },

    { path: 'contact', title: 'Contact', loadComponent: () => import('./contact/contact.component').then(m => m.ContactComponent) },
    { path: 'imprint', title: 'Imprint', loadComponent: () => import('./imprint/imprint.component').then(m => m.ImprintComponent) },
    { path: 'policy', title: 'Privacy policy', loadComponent: () => import('./policy/policy.component').then(m => m.PolicyComponent) },

    { path: 'error', title: 'Page not found', component: ErrorPageComponent },
    { path: '**', redirectTo: 'error' },
];
