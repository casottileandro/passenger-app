/** UI copy is kept outside screens so a client build can select its language. */
const messages = {
    en: {
        auth: {
            sendCodeFailure: "We couldn't send a code. Check the number and try again.",
            invalidCode: "That code isn't right. Check it and try again.",
            verifyFailure: "We couldn't check your code. Try again.",
            nameQuestion: "What's your name?",
            enterCode: 'Enter your code',
            yourName: 'Your name',
            sentTo: 'Sent to {phone}',
            verificationCode: 'Verification code',
            codePlaceholder: '6 digits',
            headline: 'Get a ride in minutes',
            instruction: "Enter your phone number and we'll text you a code.",
            phoneNumber: 'Phone number',
            phonePlaceholder: '+1 555 0142',
            continue: 'Continue',
            verify: 'Verify',
        },
        booking: {
            seats: '{count} seats · {minutes} min',
            oneSeat: '1 seat · {minutes} min',
            estimatedFare: 'Estimated fare',
            locationFailure: "We couldn't find your location. Try again.",
            placesFailure: "We couldn't load your places. Check your connection and try again.",
            account: 'Account',
            destinationQuestion: 'Where are you going{name}?',
            nameSuffix: ', {name}',
            whereTo: 'Where to?',
            searchFailure: "We couldn't search for places. Check your connection and try again.",
            back: 'Back',
            pickup: 'Pickup',
            dropoff: 'Dropoff',
            searching: 'Searching…',
            noPlaces: 'No places found. Check the spelling and try again.',
            noRidesForTrip: 'There are no rides available for this trip.',
            faresFailure: "We couldn't get fares for this trip. Go back and try again.",
            requestFailure: "We couldn't request your ride. Try again.",
            changePayment: 'Change payment method',
            cash: 'Pay with cash',
            card: 'Pay by card after the trip',
            change: 'Change',
            requestClass: 'Request {className}',
            noRides: 'No rides available',
            gettingFares: 'Getting fares',
        },
    },
    'pt-BR': {
        auth: {
            sendCodeFailure: 'Não conseguimos enviar o código. Confira o número e tente novamente.',
            invalidCode: 'O código está incorreto. Confira e tente novamente.',
            verifyFailure: 'Não conseguimos verificar o código. Tente novamente.',
            nameQuestion: 'Qual é o seu nome?',
            enterCode: 'Digite seu código',
            yourName: 'Seu nome',
            sentTo: 'Enviado para {phone}',
            verificationCode: 'Código de verificação',
            codePlaceholder: '6 dígitos',
            headline: 'Peça sua corrida em minutos',
            instruction: 'Informe seu número de telefone para receber um código por SMS.',
            phoneNumber: 'Número de telefone',
            phonePlaceholder: '+55 31 99999-9999',
            continue: 'Continuar',
            verify: 'Verificar',
        },
        booking: {
            seats: '{count} lugares · {minutes} min',
            oneSeat: '1 lugar · {minutes} min',
            estimatedFare: 'Valor estimado',
            locationFailure: 'Não conseguimos encontrar sua localização. Tente novamente.',
            placesFailure: 'Não conseguimos carregar seus lugares. Confira sua conexão e tente novamente.',
            account: 'Conta',
            destinationQuestion: 'Para onde vamos{name}?',
            nameSuffix: ', {name}',
            whereTo: 'Para onde?',
            searchFailure: 'Não conseguimos pesquisar os lugares. Confira sua conexão e tente novamente.',
            back: 'Voltar',
            pickup: 'Origem',
            dropoff: 'Destino',
            searching: 'Pesquisando…',
            noPlaces: 'Nenhum lugar encontrado. Confira o endereço e tente novamente.',
            noRidesForTrip: 'Não há corridas disponíveis para este trajeto.',
            faresFailure: 'Não conseguimos consultar os preços. Volte e tente novamente.',
            requestFailure: 'Não conseguimos solicitar a corrida. Tente novamente.',
            changePayment: 'Alterar forma de pagamento',
            cash: 'Pagar em dinheiro',
            card: 'Pagar com cartão após a corrida',
            change: 'Alterar',
            requestClass: 'Solicitar {className}',
            noRides: 'Nenhuma corrida disponível',
            gettingFares: 'Consultando preços',
        },
    },
} as const;

export type Locale = keyof typeof messages;
export type AuthMessage = keyof typeof messages.en.auth;
export type BookingMessage = keyof typeof messages.en.booking;

export function resolveLocale(deviceLocale: string): Locale {
    return /^pt(?:[-_]|$)/i.test(deviceLocale) ? 'pt-BR' : 'en';
}

export function deviceLocale(): Locale {
    try {
        return resolveLocale(Intl.DateTimeFormat().resolvedOptions().locale);
    } catch {
        return 'en';
    }
}

function interpolate(template: string, values: Record<string, string>): string {
    return template.replace(/\{(\w+)\}/g, (_match, name: string) => values[name] ?? `{${name}}`);
}

export function authText(key: AuthMessage, values: Record<string, string> = {}, locale: Locale = deviceLocale()): string {
    return interpolate(messages[locale].auth[key], values);
}

export function bookingText(key: BookingMessage, values: Record<string, string> = {}, locale: Locale = deviceLocale()): string {
    return interpolate(messages[locale].booking[key], values);
}
