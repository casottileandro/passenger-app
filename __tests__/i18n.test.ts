import { accountText, authText, bookingText, chatText, fareLineText, placesText, resolveLocale, rideText, savedPlaceText, sharedText, tripsText } from '../src/i18n';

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

    it('keeps trip details and the share link intact', () => {
        expect(rideText('shareMessage', { brand: 'Minha Marca', destination: 'Centro', link: 'https://example.org/t/1' }, 'pt-BR')).toBe(
            'Acompanhe minha corrida pela Minha Marca até Centro: https://example.org/t/1'
        );
        expect(rideText('oneStar', {}, 'pt-BR')).toBe('1 estrela');
        expect(rideText('starCount', { count: '5' }, 'pt-BR')).toBe('5 estrelas');
        expect(chatText('here', {}, 'pt-BR')).toBe('Já cheguei');
    });

    it('preserves amounts and addresses in translated receipts', () => {
        expect(tripsText('fromTo', { pickup: 'Rua A', dropoff: 'Rua B' }, 'pt-BR')).toBe('Rua A até Rua B');
        expect(tripsText('totalPaid', {}, 'pt-BR')).toBe('Total pago');
        expect(accountText('deleteQuestion', {}, 'pt-BR')).toBe('Excluir sua conta?');
        expect(placesText('title', {}, 'pt-BR')).toBe('Lugares salvos');
        expect(savedPlaceText('Home', 'home', 'pt-BR')).toBe('Casa');
        expect(savedPlaceText('Minha fazenda', 'custom', 'pt-BR')).toBe('Minha fazenda');
        expect(sharedText('locationUnavailable', {}, 'pt-BR')).toBe('Ative a localização do aplicativo para definir o local de embarque.');
        expect(sharedText('yourDriver', {}, 'pt-BR')).toBe('Seu motorista');
        expect(sharedText('addressNotFound', {}, 'pt-BR')).toContain('Inclua a cidade');
        expect(sharedText('quoteExpired', {}, 'pt-BR')).toBe('Essa opção não está mais disponível. Escolha outra.');
    });

    it('translates known fare lines without changing operator descriptions', () => {
        expect(fareLineText('Base Fee', 'BASE_FEE', 'pt-BR')).toBe('Tarifa base');
        // FleetOps can mark a service fee with BASE_FEE, so its description takes priority.
        expect(fareLineText('Service Fee', 'BASE_FEE', 'pt-BR')).toBe('Tarifa do serviço');
        expect(fareLineText('My custom fee', 'BASE_FEE', 'pt-BR')).toBe('My custom fee');
        expect(fareLineText(null, 'PEAK_HOUR_FEE', 'pt-BR')).toBe('Adicional de horário de pico');
    });
});
