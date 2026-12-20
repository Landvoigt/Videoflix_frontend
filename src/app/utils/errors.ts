/** The session ended while the app was in use; the user was already told and sent to the login. */
export class SessionExpiredError extends Error {
    constructor() {
        super('Session expired');
        this.name = 'SessionExpiredError';
    }
}
