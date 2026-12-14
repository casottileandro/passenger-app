import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView } from 'react-native';
import { useTheme, XStack, YStack } from 'tamagui';
import { BrandLogo } from '../branding/BrandLogo';
import { componentSlot } from '../extensions/components/component-slot';
import type { ComponentPropsMap } from '../extensions/components/types';
import { bookingText, deviceLocale, savedPlaceText } from '../i18n';
import type { RootStack } from '../navigation';
import { failureText } from '../services/errors';
import type { FareProposal, PaymentMethod, Place, Quote } from '../services/types';
import { useApp } from '../state/AppContext';
import { Banner, BottomStack, Button, Card, Field, floating, Icon, RoundButton, Row, Screen, T, TopStack } from '../ui';
import { RideMap } from '../ui/RideMap';

const FALLBACK_CENTER = { latitude: 1.2847, longitude: 103.8511 };

const ClassCard = componentSlot('booking.classCard', function DefaultClassCard({ quote, index, selected, onPress }: ComponentPropsMap['booking.classCard']) {
    const theme = useTheme();
    return (
        <Pressable testID='class-card' style={{ flex: 1 }} accessibilityRole='radio' accessibilityState={{ selected }} onPress={onPress}>
            <YStack borderRadius={24} backgroundColor='$surface' borderWidth={3} borderColor={selected ? '$route' : 'transparent'} padding={16} gap={6} {...floating}>
                <Icon name={index === 0 ? 'car' : 'van'} size={44} color={selected ? theme.route.val : theme.sub.val} />
                <T variant='action'>{quote?.className ?? ' '}</T>
                <T variant='secondary' tone='$sub'>{quote?.seats && quote.pickupMinutes ? bookingText(quote.seats === 1 ? 'oneSeat' : 'seats', { count: String(quote.seats), minutes: String(quote.pickupMinutes) }) : ' '}</T>
                {quote ? <T variant='title' style={{ fontVariant: ['tabular-nums'] }}>{quote.fare}</T> : <YStack width={90} height={32} borderRadius={8} backgroundColor='$raised' />}
                <T variant='caption' tone='$sub'>{bookingText('estimatedFare')}</T>
            </YStack>
        </Pressable>
    );
});

/** R7. */
export function HomeScreen({ navigation }: NativeStackScreenProps<RootStack, 'Home'>) {
    const { service, profile, setDropoff, ride, openAcceptedRide, offerNotice, offerToShow } = useApp();
    const theme = useTheme();
    const [pickup, setPickup] = useState<Place>();

    // A ride picked up again after a restart goes straight back to its screen.
    const rideId = ride?.id;
    useEffect(() => {
        if (rideId) {
            navigation.navigate('Ride');
        }
    }, [rideId, navigation]);
    const [saved, setSaved] = useState<Place[]>([]);
    const [error, setError] = useState<string>();
    const [offers, setOffers] = useState<FareProposal[]>([]);
    const [selectedOfferId, setSelectedOfferId] = useState<string>();
    const [offerError, setOfferError] = useState<string>();
    const [offerBusy, setOfferBusy] = useState(false);
    const [acceptedOrder, setAcceptedOrder] = useState<string>();
    const offerIndex = Math.max(0, offers.findIndex((offer) => offer.id === selectedOfferId));
    const visibleOffer = offers[offerIndex];

    const refreshOffers = useCallback(async () => {
        try {
            const pending = await service.pendingFareProposals();
            setOffers(pending);
            setOfferError(undefined);
        } catch (cause) {
            setOfferError(failureText(cause, bookingText('offerFailure')));
        }
    }, [service]);

    useEffect(() => {
        if (offerNotice > 0) {
            if (offerToShow) {
                setSelectedOfferId(offerToShow);
            }
            refreshOffers();
        }
    }, [offerNotice, offerToShow, refreshOffers]);

    useFocusEffect(
        useCallback(() => {
            refreshOffers();
            const timer = setInterval(refreshOffers, 15000);
            return () => clearInterval(timer);
        }, [refreshOffers])
    );

    const decideOffer = async (offer: FareProposal, payment?: 'cash' | 'pix_direct') => {
        if (offerBusy) return;
        setOfferBusy(true);
        setOfferError(undefined);
        try {
            if (payment) {
                const accepted = await service.acceptFareProposal(offer.id, payment);
                setAcceptedOrder(accepted.order_id ?? undefined);
                if (accepted.order_id) {
                    await openAcceptedRide(accepted.order_id).catch(() => false);
                }
            } else {
                await service.declineFareProposal(offer.id);
            }
            setOffers((current) => current.filter((item) => item.id !== offer.id));
            await refreshOffers();
        } catch (cause) {
            await refreshOffers();
            setOfferError(failureText(cause, bookingText('offerDecisionFailure')));
        } finally {
            setOfferBusy(false);
        }
    };

    useEffect(() => {
        service.currentPickup().then(setPickup).catch((cause) => setError(failureText(cause, bookingText('locationFailure'))));
    }, [service]);

    // Saved places can change on the account screens.
    useFocusEffect(
        useCallback(() => {
            service.savedPlaces().then(setSaved).catch((cause) => setError(failureText(cause, bookingText('placesFailure'))));
        }, [service])
    );

    const goTo = (place: Place) => {
        setDropoff(place);
        navigation.navigate('Choose');
    };

    return (
        <YStack flex={1}>
            <RideMap center={pickup?.location ?? FALLBACK_CENTER} showRider />
            <TopStack>
                <XStack justifyContent='space-between' alignItems='center'>
                    <YStack height={48} paddingHorizontal={18} borderRadius={24} backgroundColor='$surface' justifyContent='center' {...floating}>
                        <BrandLogo />
                    </YStack>
                    <RoundButton icon='user' label={bookingText('account')} onPress={() => navigation.navigate('Account')} testID='home-account' />
                </XStack>
            </TopStack>
            <BottomStack>
                {error ? <Banner tone='danger' text={error} /> : null}
                {acceptedOrder ? <Banner tone='ok' text={bookingText('offerAccepted', { order: acceptedOrder })} /> : null}
                {offerError ? <Banner tone='danger' text={offerError} /> : null}
                {visibleOffer ? (
                    <Card gap={8}>
                        {offers.length > 1 ? (
                            <XStack justifyContent='space-between' alignItems='center'>
                                <Pressable testID='offer-previous' accessibilityRole='button' accessibilityLabel={bookingText('previousOffer')} accessibilityState={{ disabled: offerIndex === 0 }} disabled={offerIndex === 0} onPress={() => setSelectedOfferId(offers[offerIndex - 1].id)}>
                                    <T variant='secondary'>{bookingText('previousOffer')}</T>
                                </Pressable>
                                <T variant='caption'>{bookingText('offerPosition', { current: String(offerIndex + 1), total: String(offers.length) })}</T>
                                <Pressable testID='offer-next' accessibilityRole='button' accessibilityLabel={bookingText('nextOffer')} accessibilityState={{ disabled: offerIndex === offers.length - 1 }} disabled={offerIndex === offers.length - 1} onPress={() => setSelectedOfferId(offers[offerIndex + 1].id)}>
                                    <T variant='secondary'>{bookingText('nextOffer')}</T>
                                </Pressable>
                            </XStack>
                        ) : null}
                        <T variant='strong'>{bookingText('offeredFare')}</T>
                        <T variant='secondary'>{bookingText('offerRoute', { pickup: visibleOffer.pickup.label, dropoff: visibleOffer.dropoff.label })}</T>
                        <T variant='title'>{bookingText('offerTotal', { amount: new Intl.NumberFormat(deviceLocale(), { style: 'currency', currency: 'BRL' }).format(visibleOffer.total / 100) })}</T>
                        <T variant='caption' tone='$sub'>{bookingText('offerExpires', { time: new Date(visibleOffer.expires_at).toLocaleTimeString(deviceLocale(), { hour: '2-digit', minute: '2-digit' }) })}</T>
                        <Button testID='offer-accept-pix' label={bookingText('offerPix')} onPress={() => decideOffer(visibleOffer, 'pix_direct')} disabled={offerBusy} />
                        <Button testID='offer-accept-cash' label={bookingText('offerCash')} onPress={() => decideOffer(visibleOffer, 'cash')} disabled={offerBusy} />
                        <Button testID='offer-decline' label={bookingText('offerDecline')} onPress={() => decideOffer(visibleOffer)} disabled={offerBusy} />
                    </Card>
                ) : null}
                <XStack gap={8}>
                    {saved.slice(0, 2).map((place) => (
                        <Pressable key={place.id} testID={`home-place-${place.saved}`} style={{ flex: 1 }} accessibilityRole='button' onPress={() => goTo(place)}>
                            <XStack height={72} borderRadius={24} backgroundColor='$surface' alignItems='center' gap={10} paddingHorizontal={14} {...floating}>
                                <YStack width={40} height={40} borderRadius={20} backgroundColor='$tint' alignItems='center' justifyContent='center'>
                                    <Icon name={place.saved === 'home' ? 'home' : place.saved === 'work' ? 'work' : 'pin'} size={20} color={theme.ink.val} />
                                </YStack>
                                <YStack flex={1}>
                                    <T variant='strong' fontWeight='700'>{savedPlaceText(place.name, place.saved)}</T>
                                    <T variant='caption' tone='$sub' fontWeight='400' numberOfLines={1}>{place.detail}</T>
                                </YStack>
                            </XStack>
                        </Pressable>
                    ))}
                </XStack>
                <Card>
                    <T variant='title'>{bookingText('destinationQuestion', { name: profile?.firstName ? bookingText('nameSuffix', { name: profile.firstName }) : '' })}</T>
                    <Pressable testID='home-where-to' accessibilityRole='button' onPress={() => navigation.navigate('Destination')}>
                        <XStack height={60} borderRadius={30} backgroundColor='$accent' alignItems='center' gap={12} paddingHorizontal={20}>
                            <Icon name='search' color={theme.on.val} />
                            <T variant='action' tone='$on'>{bookingText('whereTo')}</T>
                        </XStack>
                    </Pressable>
                </Card>
            </BottomStack>
        </YStack>
    );
}

/** R8. */
export function DestinationScreen({ navigation }: NativeStackScreenProps<RootStack, 'Destination'>) {
    const { service, setDropoff } = useApp();
    const [pickup, setPickup] = useState<Place>();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Place[]>([]);
    const [searched, setSearched] = useState(false);
    const [pickupError, setPickupError] = useState<string>();
    const [searchError, setSearchError] = useState<string>();

    useEffect(() => {
        service.currentPickup().then(setPickup).catch((cause) => setPickupError(failureText(cause, bookingText('locationFailure'))));
    }, [service]);

    useEffect(() => {
        let current = true;
        setSearched(false);
        // Every search goes to the server, so wait for a pause in typing.
        const timer = setTimeout(() => {
            service
                .searchPlaces(query)
                .then((places) => {
                    if (current) {
                        setSearchError(undefined);
                        setResults(places);
                        setSearched(true);
                    }
                })
                .catch((cause) => current && setSearchError(failureText(cause, bookingText('searchFailure'))));
        }, query ? 300 : 0);
        return () => {
            current = false;
            clearTimeout(timer);
        };
    }, [service, query]);

    return (
        <Screen>
            <XStack>
                <RoundButton icon='back' label={bookingText('back')} onPress={navigation.goBack} testID='back' />
            </XStack>
            <Field label={bookingText('pickup')} value={pickup?.name ?? ''} editable={false} />
            {pickupError ? <Banner tone='danger' text={pickupError} /> : null}
            <Field testID='destination-input' label={bookingText('dropoff')} value={query} onChangeText={setQuery} placeholder={bookingText('whereTo')} autoFocus autoCorrect={false} />
            <ScrollView keyboardShouldPersistTaps='handled'>
                {results.map((place, index) => (
                    <Row
                        key={place.id}
                        testID='place-row'
                        title={savedPlaceText(place.name, place.saved)}
                        subtitle={place.detail}
                        icon={place.saved === 'home' ? 'home' : place.saved === 'work' ? 'work' : 'pin'}
                        last={index === results.length - 1}
                        onPress={() => {
                            setDropoff(place);
                            navigation.navigate('Choose');
                        }}
                    />
                ))}
                {searchError ? <Banner tone='danger' text={searchError} /> : null}
                {!searchError && !searched && query.trim() ? <T tone='$sub'>{bookingText('searching')}</T> : null}
                {!searchError && searched && query.trim() && results.length === 0 ? <T tone='$sub'>{bookingText('noPlaces')}</T> : null}
            </ScrollView>
        </Screen>
    );
}

/** R10. Selecting a class only highlights it; requesting is always the one main action. */
export function ChooseScreen({ navigation }: NativeStackScreenProps<RootStack, 'Choose'>) {
    const { service, dropoff, requestRide } = useApp();
    const theme = useTheme();
    const [pickup, setPickup] = useState<Place>();
    const [quotes, setQuotes] = useState<Quote[]>();
    const [selected, setSelected] = useState<string>();
    const [payment, setPayment] = useState<PaymentMethod>('cash');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string>();

    useEffect(() => {
        service
            .currentPickup()
            .then(async (place) => {
                setPickup(place);
                if (dropoff) {
                    const found = await service.quotes(place, dropoff);
                    setQuotes(found);
                    setSelected(found[0]?.id);
                    setError(found.length ? undefined : bookingText('noRidesForTrip'));
                }
            })
            .catch((cause) => setError(failureText(cause, bookingText('faresFailure'))));
    }, [service, dropoff]);

    const quote = quotes?.find((item) => item.id === selected);

    const request = async () => {
        if (!pickup || !quote) {
            return;
        }
        setBusy(true);
        setError(undefined);
        try {
            await requestRide({ pickup, quote, payment });
            navigation.reset({ index: 0, routes: [{ name: 'Ride' }] });
        } catch (cause) {
            setError(failureText(cause, bookingText('requestFailure')));
        } finally {
            setBusy(false);
        }
    };

    return (
        <YStack flex={1}>
            <RideMap
                center={pickup?.location ?? FALLBACK_CENTER}
                pickup={pickup?.location}
                dropoff={dropoff?.location}
                route={pickup && dropoff ? [pickup.location, dropoff.location] : undefined}
                insets={{ top: 130, bottom: 410 }}
            />
            <TopStack>
                <XStack gap={12} alignItems='center'>
                    <RoundButton icon='back' label={bookingText('back')} onPress={navigation.goBack} testID='back' />
                    <YStack flex={1} height={48} paddingHorizontal={16} borderRadius={24} backgroundColor='$surface' justifyContent='center' {...floating}>
                        <T variant='secondary' fontWeight='600' numberOfLines={1}>{pickup?.name} → {dropoff?.name}</T>
                    </YStack>
                </XStack>
            </TopStack>
            <BottomStack>
                {error ? <Banner tone='danger' text={error} /> : null}
                <XStack gap={10}>
                    {(quotes ?? [undefined, undefined]).map((item, index) => {
                        return <ClassCard key={item?.id ?? index} quote={item} index={index} selected={item ? item.id === selected : false} onPress={() => item && setSelected(item.id)} />;
                    })}
                </XStack>
                <Card padding={12} gap={8}>
                    <Pressable testID='payment-method' accessibilityRole='button' accessibilityLabel={bookingText('changePayment')} onPress={() => setPayment(payment === 'cash' ? 'card' : 'cash')}>
                        <XStack minHeight={48} alignItems='center' gap={10} paddingHorizontal={8}>
                            <Icon name={payment === 'cash' ? 'cash' : 'card'} color={theme.text.val} />
                            <T variant='strong' flex={1}>{bookingText(payment === 'cash' ? 'cash' : 'card')}</T>
                            <T variant='secondary' tone='$sub' fontWeight='600'>{bookingText('change')}</T>
                        </XStack>
                    </Pressable>
                    <Button testID='request-ride' label={quote ? bookingText('requestClass', { className: quote.className }) : bookingText(quotes ? 'noRides' : 'gettingFares')} onPress={request} disabled={!quote} loading={busy} />
                </Card>
            </BottomStack>
        </YStack>
    );
}
