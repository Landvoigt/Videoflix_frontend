import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { AlertService } from '../services/alert.service';
import { LoginComponent } from './login.component';

const LOGIN = `${environment.API_BASE_URL}/auth/login/`;

describe('LoginComponent', () => {
    let fixture: ComponentFixture<LoginComponent>;
    let http: HttpTestingController;

    const submitButton = () => fixture.nativeElement.querySelector('button[type=submit]') as HTMLButtonElement;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideZonelessChangeDetection(), provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
        });
        http = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(LoginComponent);
        fixture.detectChanges();
    });

    function fill(identifier: string, password: string): void {
        fixture.componentInstance.loginForm.setValue({ identifier, password });
        fixture.detectChanges();
    }

    it('can only be sent when filled in', () => {
        expect(submitButton().disabled).toBe(true);
        fill('anna', 'secret');
        expect(submitButton().disabled).toBe(false);
    });

    it('logs in and opens the profiles', () => {
        const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
        fill(' anna ', ' secret ');
        submitButton().click();
        expect(submitButton().disabled).toBe(true);

        const request = http.expectOne(LOGIN);
        expect(request.request.body).toEqual({ login: 'anna', password: ' secret ' });
        request.flush({ access: 'token', user: {} });
        expect(navigate.mock.lastCall![0][0]).toContain('selection');
    });

    it('offers a new link if the email is not confirmed yet', () => {
        const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
        let action: (() => void) | undefined;
        TestBed.inject(AlertService).getAlert().subscribe((alert) => action = alert?.action?.run);
        fill('anna@example.com', 'secret');
        submitButton().click();
        http.expectOne(LOGIN).flush({ detail: 'Please confirm.', code: 'email_not_verified' }, { status: 403, statusText: 'Forbidden' });

        action!();
        expect(navigate).toHaveBeenCalledWith(['/resend_verification'], { state: { email: 'anna@example.com' } });
    });

    it('shows the message of the server and can be tried again', () => {
        let message: string | undefined;
        TestBed.inject(AlertService).getAlert().subscribe((alert) => message = alert?.message);
        fill('anna', 'wrong');
        submitButton().click();
        http.expectOne(LOGIN).flush({ detail: 'Wrong credentials.' }, { status: 400, statusText: 'Bad Request' });
        expect(message).toContain('Wrong credentials.');
        expect(submitButton().disabled).toBe(false);
    });
});
