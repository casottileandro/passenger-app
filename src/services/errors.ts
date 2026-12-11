import { sharedText } from '../i18n';

export class NotConfiguredError extends Error {
    constructor() {
        super('This app has no Fleetbase server set. Set FLEETBASE_HOST and FLEETBASE_API_KEY in .env.');
    }
}

/** Thrown by the parts of the service that haven't been connected yet, so they fail visibly. */
export class NotConnectedError extends Error {
    constructor(method: string) {
        super(`${method} isn't connected to Fleet-Ops yet.`);
    }
}

export class LocationUnavailableError extends Error {
    constructor() {
        super('Turn on location for this app to set your pickup.');
    }
}

export class AddressNotFoundError extends Error {
    constructor() {
        super('Address not found.');
    }
}

export class QuoteExpiredError extends Error {
    constructor() {
        super('Selected fare is no longer available.');
    }
}

/** What a screen tells the rider. Only network and server failures use the screen's own wording. */
export const failureText = (cause: unknown, fallback: string) => {
    if (cause instanceof NotConnectedError) {
        return sharedText('notAvailable');
    }
    if (cause instanceof LocationUnavailableError) return sharedText('locationUnavailable');
    if (cause instanceof NotConfiguredError) return sharedText('notConfigured');
    if (cause instanceof AddressNotFoundError) return sharedText('addressNotFound');
    if (cause instanceof QuoteExpiredError) return sharedText('quoteExpired');
    return fallback;
};
