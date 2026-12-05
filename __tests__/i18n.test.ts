import { authText, bookingText, resolveLocale } from '../src/i18n';

describe('Passenger Portuguese copy', () => {
    it('selects Brazilian Portuguese for Portuguese phone locales', () => {
        expect(resolveLocale('pt-BR')).toBe('pt-BR');
        expect(resolveLocale('pt-PT')).toBe('pt-BR');
        expect(resolveLocale('en-US')).toBe('en');
    });

    it('keeps the destination number when translating the SMS confirmation', () => {
        expect(authText('sentTo', { phone: '+55 31 99999-9999' }, 'pt-BR')).toBe('Enviado para +55 31 99999-9999');
        expect(authText('sentTo', { phone: '+1 555 0142' }, 'en')).toBe('Sent to +1 555 0142');
    });

    it('keeps the selected car class and uses singular seating in Portuguese', () => {
        expect(bookingText('requestClass', { className: 'Comfort' }, 'pt-BR')).toBe('Solicitar Comfort');
        expect(bookingText('oneSeat', { minutes: '5' }, 'pt-BR')).toBe('1 lugar · 5 min');
        expect(bookingText('seats', { count: '4', minutes: '5' }, 'pt-BR')).toBe('4 lugares · 5 min');
    });
});
