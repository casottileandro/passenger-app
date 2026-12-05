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
    },
} as const;

export type Locale = keyof typeof messages;
export type AuthMessage = keyof typeof messages.en.auth;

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

export function authText(key: AuthMessage, values: Record<string, string> = {}, locale: Locale = deviceLocale()): string {
    const source = locale === 'pt-BR' ? messages['pt-BR'].auth : messages.en.auth;
    return source[key].replace(/\{(\w+)\}/g, (_match, name: string) => values[name] ?? `{${name}}`);
}
