import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { FrontpageComponent } from './frontpage/frontpage.component';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';
import { RegisterSuccessComponent } from './register-success/register-success.component';
import { SendMailComponent } from './send-mail/send-mail.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { UpdateUsernameComponent } from './update-username/update-username.component';
import { ProfilesComponent } from './profiles/profiles.component';
import { MainpageComponent } from './mainpage/mainpage.component';
import { DashboardComponent } from './mainpage/dashboard/dashboard.component';
import { VideoComponent } from './video/video.component';
import { ErrorPageComponent } from './error-page/error-page.component';
import { AuthService } from './services/auth.service';

const loggedIn = () => inject(AuthService).canActivate();
const loggedOut = () => inject(AuthService).redirectIfLoggedIn();

export const routes: Routes = [
    { path: '', redirectTo: 'welcome', pathMatch: 'full' },

    { path: 'welcome', component: FrontpageComponent },
    { path: 'login', component: LoginComponent, canActivate: [loggedOut] },
    { path: 'register', component: RegisterComponent, canActivate: [loggedOut] },
    { path: 'register_success', component: RegisterSuccessComponent, canActivate: [loggedOut] },
    { path: 'send_mail', component: SendMailComponent, canActivate: [loggedOut] },
    { path: 'reset_password', component: ResetPasswordComponent, canActivate: [loggedOut] },
    { path: 'update_username', component: UpdateUsernameComponent, canActivate: [loggedIn] },
    { path: 'dashboard', component: DashboardComponent, canActivate: [loggedIn] },

    { path: 'selection', component: ProfilesComponent, canActivate: [loggedIn] },
    { path: 'mainpage', component: MainpageComponent, canActivate: [loggedIn] },
    { path: 'video', component: VideoComponent, canActivate: [loggedIn] },

    { path: 'contact', loadComponent: () => import('./contact/contact.component').then(m => m.ContactComponent) },
    { path: 'imprint', loadComponent: () => import('./imprint/imprint.component').then(m => m.ImprintComponent) },
    { path: 'policy', loadComponent: () => import('./policy/policy.component').then(m => m.PolicyComponent) },

    { path: 'error', component: ErrorPageComponent },
    { path: '**', redirectTo: 'error' },
];
