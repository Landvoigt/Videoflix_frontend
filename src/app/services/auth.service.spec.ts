import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { EMPTY } from 'rxjs';
import { environment } from '../../environments/environment';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { SessionExpiredError } from '../utils/errors';
import { AlertService } from './alert.service';
import { AuthService } from './auth.service';
import { ErrorService } from './error.service';

const API = environment.API_BASE_URL;
const REFRESH = `${API}/auth/refresh/`;

describe('session handling', () => {
    let auth: AuthService;
    let http: HttpTestingController;
    let navigate: ReturnType<typeof vi.fn>;
    let alerts: (string | undefined)[];

    /** Lets promises and (fake) timers run. */
    const wait = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

    beforeEach(() => {
        vi.useFakeTimers();
        localStorage.clear();
        navigate = vi.fn();
        TestBed.configureTestingModule({
            providers: [
                provideZonelessChangeDetection(),
                provideHttpClient(withInterceptors([authInterceptor])),
                provideHttpClientTesting(),
                { provide: Router, useValue: { navigate, events: EMPTY } },
            ],
        });
        auth = TestBed.inject(AuthService);
        http = TestBed.inject(HttpTestingController);
        alerts = [];
        TestBed.inject(AlertService).getAlert().subscribe((alert) => alerts.push(alert?.message));
    });

    afterEach(() => vi.useRealTimers());

    it('retries when the server has a hiccup and keeps the session', async () => {
        localStorage.setItem('currentProfileId', '7');
        const results: boolean[] = [];
        auth.ensureSession().subscribe((loggedIn) => results.push(loggedIn));
        await wait();
        http.expectOne(REFRESH).flush(null, { status: 500, statusText: 'Server Error' });
        await wait(1000);
        http.expectOne(REFRESH).flush({ access: 'token' });
        await wait();

        expect(results).toEqual([true]);
        expect(localStorage.getItem('currentProfileId')).toBe('7');
    });

    it('does not forget the profile if the server stays unreachable, and asks again later', async () => {
        localStorage.setItem('currentProfileId', '7');
        const results: boolean[] = [];
        auth.canActivate().subscribe((allowed) => results.push(allowed));
        for (const delay of [0, 1000, 2000]) {
            await wait(delay);
            http.expectOne(REFRESH).error(new ProgressEvent('error'));
        }
        await wait();

        expect(results).toEqual([false]);
        expect(localStorage.getItem('currentProfileId')).toBe('7');
        expect(alerts).toContain(TestBed.inject(ErrorService).NO_RESPONSE);

        auth.ensureSession().subscribe();
        await wait();
        http.expectOne(REFRESH);
    });

    it('ends the session without retry if the server rejects the refresh token', async () => {
        localStorage.setItem('currentProfileId', '7');
        const results: boolean[] = [];
        auth.ensureSession().subscribe((loggedIn) => results.push(loggedIn));
        await wait();
        http.expectOne(REFRESH).flush(null, { status: 401, statusText: 'Unauthorized' });
        await wait(5000);

        expect(results).toEqual([false]);
        expect(localStorage.getItem('currentProfileId')).toBeNull();
        http.expectNone(REFRESH);
    });

    it('refreshes once for parallel requests and repeats them', async () => {
        auth.accessToken.set('old');
        const client = TestBed.inject(HttpClient);
        const answers: unknown[] = [];
        client.get(`${API}/videos/`).subscribe((answer) => answers.push(answer));
        client.get(`${API}/series/`).subscribe((answer) => answers.push(answer));
        for (const path of ['videos', 'series']) http.expectOne(`${API}/${path}/`).flush(null, { status: 401, statusText: 'Unauthorized' });
        await wait();
        http.expectOne(REFRESH).flush({ access: 'new' });
        await wait();
        for (const path of ['videos', 'series']) {
            const request = http.expectOne(`${API}/${path}/`);
            expect(request.request.headers.get('Authorization')).toBe('Bearer new');
            request.flush(path);
        }
        expect(answers).toEqual(['videos', 'series']);
    });

    it('shows only the "expired" message when the session is gone', async () => {
        auth.accessToken.set('old');
        const errors = TestBed.inject(ErrorService);
        let received: unknown;
        TestBed.inject(HttpClient).get(`${API}/videos/`).subscribe({ error: (error) => { received = error; errors.handleError(error); } });
        http.expectOne(`${API}/videos/`).flush({ detail: 'Given token not valid for any token type' }, { status: 401, statusText: 'Unauthorized' });
        await wait();
        http.expectOne(REFRESH).flush(null, { status: 401, statusText: 'Unauthorized' });
        await wait();

        expect(received).toBeInstanceOf(SessionExpiredError);
        expect(alerts.at(-1)).toBe('Your session has expired. Please log in again.');
        expect(navigate).toHaveBeenLastCalledWith(['/login']);
    });
});
