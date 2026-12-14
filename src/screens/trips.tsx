import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import { Linking, ScrollView } from 'react-native';
import { XStack, YStack } from 'tamagui';
import { branding as brand } from '../branding';
import { componentSlot } from '../extensions/components/component-slot';
import type { ComponentPropsMap } from '../extensions/components/types';
import { tripsText } from '../i18n';
import type { RootStack } from '../navigation';
import type { Trip } from '../services/types';
import { useApp } from '../state/AppContext';
import { Avatar, Banner, BottomStack, Button, Card, Header, Lines, RoundButton, Row, Screen, T, TopStack } from '../ui';
import { RideMap } from '../ui/RideMap';
import { formatDate, formatDay } from '../utils/format';
import { share } from '../utils/share';

const withClass = (trip: Trip) => [formatDate(trip.date), trip.className].filter(Boolean).join(' · ');

const TripRow = componentSlot('trips.row', ({ trip, last, onPress }: ComponentPropsMap['trips.row']) => (
    <Row
        testID='trip-row'
        title={trip.dropoff.name}
        subtitle={trip.status === 'canceled' ? tripsText('canceledDate', { date: formatDay(trip.date) }) : withClass(trip)}
        icon={trip.className === 'XL' ? 'van' : 'car'}
        trailing={trip.fare?.total ?? (trip.status === 'canceled' ? tripsText('noCharge') : undefined)}
        last={last}
        onPress={onPress}
    />
));

/** R29 and its empty state. */
export function TripsScreen({ navigation }: NativeStackScreenProps<RootStack, 'Trips'>) {
    const { service } = useApp();
    const [trips, setTrips] = useState<Trip[]>();
    const [failed, setFailed] = useState(false);

    useFocusEffect(
        useCallback(() => {
            service.trips().then(setTrips).catch(() => setFailed(true));
        }, [service])
    );

    return (
        <Screen>
            <Header title={tripsText('title')} onBack={navigation.goBack} />
            {failed ? <Banner tone='danger' text={tripsText('loadFailure')} /> : null}
            {!trips && !failed ? <T tone='$sub'>{tripsText('loadingTrips')}</T> : null}
            {trips?.length === 0 ? (
                <YStack flex={1} alignItems='center' justifyContent='center' gap={8}>
                    <T variant='title' textAlign='center'>{tripsText('noTrips')}</T>
                    <T tone='$sub' textAlign='center'>{tripsText('emptyDetails')}</T>
                    <YStack alignSelf='stretch' paddingTop={12}>
                        <Button label={tripsText('bookRide')} onPress={() => navigation.popToTop()} />
                    </YStack>
                </YStack>
            ) : (
                <ScrollView>
                    {trips?.map((trip, index) => (
                        <TripRow key={trip.id} trip={trip} last={index === trips.length - 1} onPress={() => navigation.navigate('Trip', { tripId: trip.id })} />
                    ))}
                </ScrollView>
            )}
        </Screen>
    );
}

function useTrip(tripId: string) {
    const { service } = useApp();
    const [trip, setTrip] = useState<Trip>();
    const [failed, setFailed] = useState(false);
    useFocusEffect(
        useCallback(() => {
            service
                .trip(tripId)
                .then((found) => {
                    setTrip(found);
                    setFailed(!found);
                })
                .catch(() => setFailed(true));
        }, [service, tripId])
    );
    return { trip, failed };
}

/** Keeps a way back while a trip loads or if it can't be loaded. */
function TripPlaceholder({ title, failed, onBack }: { title: string; failed: boolean; onBack: () => void }) {
    return (
        <Screen>
            <Header title={title} onBack={onBack} />
            {failed ? <Banner tone='danger' text={tripsText('tripFailure')} /> : <T tone='$sub'>{tripsText('loading')}</T>}
        </Screen>
    );
}

/** R30. */
export function TripScreen({ navigation, route }: NativeStackScreenProps<RootStack, 'Trip'>) {
    const { trip, failed } = useTrip(route.params.tripId);
    if (!trip) {
        return <TripPlaceholder title={tripsText('trip')} failed={failed} onBack={navigation.goBack} />;
    }
    return (
        <YStack flex={1}>
            <RideMap center={trip.pickup.location} pickup={trip.pickup.location} dropoff={trip.dropoff.location} route={trip.route} insets={{ top: 100, bottom: 360 }} />
            <TopStack>
                <XStack>
                    <RoundButton icon='back' label={tripsText('back')} onPress={navigation.goBack} testID='back' />
                </XStack>
            </TopStack>
            <BottomStack>
                <Card testID='trip-details'>
                    <YStack>
                        <T variant='caption' tone='$sub'>{formatDate(trip.date)}</T>
                        <T variant='title'>{trip.dropoff.name}</T>
                    </YStack>
                    {trip.driver ? (
                        <XStack alignItems='center' gap={12}>
                            <Avatar initials={trip.driver.initials} size={52} />
                            <YStack flex={1}>
                                <T variant='action'>{trip.driver.name}</T>
                                <T variant='secondary' tone='$sub'>{trip.driver.vehicle} · {trip.driver.plate}</T>
                            </YStack>
                        </XStack>
                    ) : null}
                    {trip.fare ? (
                        <Lines lines={trip.summary ? [{ label: tripsText('distanceTime'), amount: trip.summary }] : []} total={{ label: tripsText('finalFare'), amount: trip.fare.total }} />
                    ) : (
                        <T tone='$sub'>{tripsText(trip.status === 'canceled' ? 'canceledDetails' : 'fareUnavailable')}</T>
                    )}
                    <XStack gap={8}>
                        {trip.fare ? <Button testID='trip-receipt' label={tripsText('receipt')} kind='second' flex={1} onPress={() => navigation.navigate('Receipt', { tripId: trip.id })} /> : null}
                        <Button label={tripsText('getHelp')} kind='second' flex={1} onPress={() => navigation.navigate('Help')} />
                    </XStack>
                </Card>
            </BottomStack>
        </YStack>
    );
}

/** R28. */
export function ReceiptScreen({ navigation, route }: NativeStackScreenProps<RootStack, 'Receipt'>) {
    const { trip, failed } = useTrip(route.params.tripId);
    const [note, setNote] = useState<{ text: string; tone: 'ok' | 'danger' }>();
    if (!trip?.fare) {
        return <TripPlaceholder title={tripsText('receipt')} failed={failed || Boolean(trip)} onBack={navigation.goBack} />;
    }
    const { fare } = trip;
    // Fleet-Ops doesn't record how a trip was paid until M6, so don't claim anything until then.
    const totalLabel = tripsText(trip.paid === undefined ? 'total' : trip.paid ? 'totalPaid' : 'totalOwed');
    const paidWith = !trip.payment ? undefined : tripsText(trip.payment === 'cash' ? 'paidCash' : trip.payment === 'pix_direct' ? 'pixDirect' : trip.paid ? 'paidCard' : 'cardNotCompleted');

    const shareReceipt = async () => {
        const text = [
            tripsText('receiptHeading', { brand: brand.name }),
            withClass(trip),
            tripsText('fromTo', { pickup: trip.pickup.name, dropoff: trip.dropoff.name }),
            ...fare.lines.map((line) => `${line.label}: ${line.amount}`),
            `${totalLabel}: ${fare.total}`,
            ...(paidWith ? [paidWith] : []),
        ].join('\n');
        try {
            const outcome = await share(text);
            setNote(outcome === 'copied' ? { text: tripsText('copied'), tone: 'ok' } : undefined);
        } catch {
            setNote({ text: tripsText('shareFailure'), tone: 'danger' });
        }
    };

    return (
        <Screen>
            <Header title={tripsText('receipt')} onBack={navigation.goBack} />
            <ScrollView contentContainerStyle={{ gap: 14 }}>
                <T tone='$sub'>{withClass(trip)}</T>
                <YStack testID='receipt-lines'>
                    <Lines lines={fare.lines} total={{ label: totalLabel, amount: fare.total }} />
                </YStack>
                <YStack>
                    {paidWith ? <Row title={paidWith} icon={trip.payment === 'card' ? 'card' : 'cash'} /> : null}
                    <Row title={trip.pickup.name} subtitle={tripsText('to', { dropoff: trip.dropoff.name })} icon='pin' last />
                </YStack>
                {note ? <Banner text={note.text} tone={note.tone} /> : null}
            </ScrollView>
            <Button label={tripsText('shareReceipt')} kind='second' onPress={shareReceipt} />
            {brand.support?.email ? <Button label={tripsText('reportProblem')} kind='ghost' onPress={() => Linking.openURL(`mailto:${brand.support?.email}?subject=${encodeURIComponent(tripsText('emailSubject', { date: formatDay(trip.date) }))}`)} /> : null}
        </Screen>
    );
}
