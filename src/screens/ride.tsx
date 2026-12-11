import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, TextInput } from 'react-native';
import { useTheme, XStack, YStack } from 'tamagui';
import { branding as brand, fontFace } from '../branding';
import { componentSlot } from '../extensions/components/component-slot';
import type { ComponentPropsMap } from '../extensions/components/types';
import { deviceLocale, rideText } from '../i18n';
import type { RootStack } from '../navigation';
import type { Checkout, PaymentResult } from '../services/types';
import { useApp } from '../state/AppContext';
import { Avatar, Banner, BottomStack, Button, Card, Icon, Lines, Plate, Row, Screen, T, TopStack } from '../ui';
import { HostedCheckout } from '../ui/HostedCheckout';
import { RideMap } from '../ui/RideMap';
import { share } from '../utils/share';

const DriverCard = componentSlot('ride.driverCard', ({ driver, compact }: ComponentPropsMap['ride.driverCard']) => (
    <XStack alignItems='center' gap={12}>
        <Avatar initials={driver.initials} size={compact ? 52 : 60} />
        <YStack flex={1}>
            <T variant='action'>{driver.name}</T>
            <T variant='secondary' tone='$sub'>{driver.rating ? `★ ${driver.rating.toLocaleString(deviceLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}` : rideText('newDriver')} · {compact ? driver.plate : driver.vehicle}</T>
        </YStack>
    </XStack>
));

/** R13, R14, R16, R17, R18 and R18s. One screen, because the map stays put as the status changes. */
export function RideScreen({ navigation }: NativeStackScreenProps<RootStack, 'Ride'>) {
    const { service, ride, cancelRide, clearRide, contacts } = useApp();
    const [safety, setSafety] = useState(false);
    const [shareNote, setShareNote] = useState<{ text: string; tone: 'ok' | 'danger' }>();

    useEffect(() => {
        if (ride?.status === 'completed') {
            navigation.reset({ index: 0, routes: [{ name: 'Pay' }] });
        }
    }, [ride?.status, navigation]);

    if (!ride) {
        return null;
    }

    const cancel = async () => {
        await cancelRide();
        navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    };

    // The ride has already ended, so there is nothing to cancel.
    const leave = () => {
        clearRide();
        navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    };

    const shareTrip = async () => {
        try {
            const link = await service.shareLink(ride.id);
            const outcome = await share(rideText('shareMessage', { brand: brand.name, destination: ride.dropoff.name, link }));
            setShareNote(outcome === 'copied' ? { text: rideText('linkCopied'), tone: 'ok' } : undefined);
        } catch {
            setShareNote({ text: rideText('shareFailure'), tone: 'danger' });
        }
    };

    const { status, driver } = ride;
    const onTrip = status === 'in_progress';
    const hasDriver = status === 'driver_en_route' || status === 'arrived' || onTrip;

    return (
        <YStack flex={1}>
            <RideMap
                center={ride.pickup.location}
                showRider={status === 'searching'}
                pickup={hasDriver && !onTrip ? ride.pickup.location : undefined}
                dropoff={onTrip ? ride.dropoff.location : undefined}
                route={hasDriver ? ride.route : undefined}
                car={hasDriver ? ride.carPosition : undefined}
                insets={{ top: 150, bottom: 360 }}
            />

            {status === 'driver_en_route' ? (
                <TopStack>
                    <Card testID='ride-en-route' paddingVertical={14} gap={2}>
                        <T variant='title' style={{ fontVariant: ['tabular-nums'] }}>{ride.etaMinutes ? rideText('arriving', { minutes: String(ride.etaMinutes) }) : rideText('driverOnWay')}</T>
                        <T variant='secondary' tone='$sub'>{rideText('pickupAt', { place: ride.pickup.name })}</T>
                    </Card>
                </TopStack>
            ) : null}
            {status === 'arrived' && driver ? (
                <TopStack>
                    <Card testID='ride-arrived' backgroundColor='$accent' paddingVertical={16} gap={2}>
                        <T variant='title' tone='$on'>{rideText('driverHere', { name: driver.name.split(' ')[0] })}</T>
                        <T variant='secondary' tone='$on'>{rideText('waitingAt', { place: ride.pickup.name })}</T>
                    </Card>
                </TopStack>
            ) : null}
            {onTrip ? (
                <TopStack>
                    <Card testID='ride-in-progress' paddingVertical={14} gap={2}>
                        <T variant='title' style={{ fontVariant: ['tabular-nums'] }}>{ride.etaMinutes ? rideText('minutesToGo', { minutes: String(ride.etaMinutes) }) : rideText('onYourWay')}</T>
                        <T variant='secondary' tone='$sub'>{rideText('headingTo', { place: ride.dropoff.name })}</T>
                    </Card>
                </TopStack>
            ) : null}

            <BottomStack>
                {hasDriver && ride.stale ? <Banner text={rideText('stalePosition')} tone='warn' /> : null}
                {shareNote ? <Banner text={shareNote.text} tone={shareNote.tone} /> : null}
                {safety ? (
                    <Card>
                        <T variant='title'>{rideText('yourSafety')}</T>
                        <T tone='$sub'>{rideText('safetyHelp')}</T>
                        <YStack>
                            <Row title={rideText('callEmergency')} subtitle={contacts.emergencyNumber} icon='phone' onPress={() => Linking.openURL(`tel:${contacts.emergencyNumber}`)} />
                            <Row title={rideText('shareTrip')} subtitle={rideText('shareSubtitle')} icon='share' onPress={shareTrip} last={!contacts.supportPhone} />
                            {contacts.supportPhone ? <Row title={rideText('contactBrand', { brand: brand.name })} subtitle={rideText('getHelp')} icon='help' onPress={() => Linking.openURL(`tel:${contacts.supportPhone}`)} last /> : null}
                        </YStack>
                        <Button label={rideText('close')} kind='second' onPress={() => setSafety(false)} />
                    </Card>
                ) : (
                <Card>
                    {status === 'searching' ? (
                        <>
                            <T testID='ride-searching' variant='title'>{rideText('findingDriver')}</T>
                            <T tone='$sub'>{rideText('searchDetails', { place: ride.pickup.name, fare: ride.quote.fare })}</T>
                            <Button testID='ride-cancel-request' label={rideText('cancelRequest')} kind='second' onPress={cancel} />
                        </>
                    ) : null}

                    {status === 'no_driver' ? (
                        <>
                            <T variant='title'>{rideText('noDrivers')}</T>
                            <T tone='$sub'>{rideText('noDriversDetails')}</T>
                            <Button label={rideText('chooseAnother')} onPress={leave} />
                        </>
                    ) : null}

                    {status === 'canceled' ? (
                        <>
                            <T variant='title'>{rideText('canceled')}</T>
                            <T tone='$sub'>{rideText('canceledDetails', { brand: brand.name })}</T>
                            <Button label={rideText('backHome')} onPress={leave} />
                        </>
                    ) : null}

                    {hasDriver && driver ? (
                        <>
                            <DriverCard driver={driver} compact={onTrip} />
                            {onTrip ? (
                                <XStack gap={8}>
                                    <Button label={rideText('shareTrip')} kind='second' flex={1} onPress={shareTrip} />
                                    <Button testID='ride-safety' label={rideText('safety')} kind='second' flex={1} onPress={() => setSafety(true)} />
                                </XStack>
                            ) : (
                                <>
                                    <Plate
                                        label={rideText(status === 'arrived' ? 'checkPlate' : 'lookForPlate')}
                                        plate={driver.plate}
                                        size={status === 'arrived' ? 52 : 44}
                                    />
                                    <XStack gap={8}>
                                        <Button label={rideText('cancel')} kind='second' flex={1} onPress={cancel} />
                                        <Button testID='ride-message-driver' label={rideText('messageDriver', { name: driver.name.split(' ')[0] })} flex={2} onPress={() => navigation.navigate('Chat')} />
                                    </XStack>
                                </>
                            )}
                        </>
                    ) : null}
                </Card>
                )}
            </BottomStack>
        </YStack>
    );
}

/** R23, R24, R24c and R26. The checkout page itself comes from the payment provider. */
export function PayScreen({ navigation }: NativeStackScreenProps<RootStack, 'Pay'>) {
    const { service, ride } = useApp();
    const [stage, setStage] = useState<'fare' | 'checkout' | 'failed' | 'paid'>('fare');
    const [checkout, setCheckout] = useState<Checkout>();

    if (!ride?.fare) {
        return null;
    }
    const driverName = ride.driver?.name.split(' ')[0] ?? rideText('yourDriver');
    const cash = ride.payment === 'cash';
    const directPix = ride.payment === 'pix_direct';
    const rate = () => navigation.reset({ index: 0, routes: [{ name: 'Rate' }] });

    const startCheckout = async () => {
        setCheckout(undefined);
        setStage('checkout');
        try {
            setCheckout(await service.createCheckout(ride.id));
        } catch {
            setStage('failed');
        }
    };

    const finishCheckout = async (reported: PaymentResult) => {
        try {
            setStage(await service.confirmPayment(ride.id, reported));
        } catch {
            setStage('failed');
        }
    };

    if (stage === 'checkout') {
        return (
            <Screen>
                <T variant='caption' tone='$sub'>{rideText('secureCheckout')}</T>
                <T variant='title'>{rideText('payAmount', { amount: ride.fare.total })}</T>
                <YStack flex={1} borderRadius={20} overflow='hidden' borderWidth={1} borderColor='$line'>
                    {checkout ? <HostedCheckout checkout={checkout} onResult={finishCheckout} /> : null}
                </YStack>
                <Button label={rideText('paidAction')} kind='second' onPress={() => finishCheckout('paid')} />
                <Button label={rideText('closeWithoutPaying')} kind='ghost' onPress={() => setStage('failed')} />
            </Screen>
        );
    }

    return (
        <Screen>
            <ScrollView contentContainerStyle={{ gap: 14 }}>
                <T variant='title'>{stage === 'paid' ? rideText('thanks') : cash ? rideText('payCash', { name: driverName }) : directPix ? rideText('payPixDirect', { name: driverName }) : rideText('tripComplete')}</T>
                <T testID='pay-fare' variant='glance' style={{ fontVariant: ['tabular-nums'] }}>{ride.fare.total}</T>
                <Lines lines={ride.fare.lines} />
                <T variant='secondary' tone='$sub'>{rideText('fareDetails', { estimate: ride.fare.estimate })}</T>
                {stage === 'failed' ? <Banner tone='danger' text={rideText('paymentFailed')} /> : null}
                {stage === 'paid' ? <Banner tone='ok' text={rideText('paymentReceived')} /> : null}
            </ScrollView>
            {stage === 'paid' ? <Button label={rideText('viewReceipt')} kind='second' onPress={() => navigation.navigate('Receipt', { tripId: ride.id })} /> : null}
            {stage === 'failed' ? <Button label={rideText('contactBrand', { brand: brand.name })} kind='second' onPress={() => navigation.navigate('Help')} /> : null}
            {cash || directPix || stage === 'paid' ? (
                <Button testID='pay-rate' label={rideText(cash ? 'paidRate' : 'rateRide')} onPress={rate} />
            ) : (
                <Button label={rideText(stage === 'failed' ? 'tryAgain' : 'continuePayment')} onPress={startCheckout} />
            )}
        </Screen>
    );
}

/** R27. */
export function RateScreen({ navigation }: NativeStackScreenProps<RootStack, 'Rate'>) {
    const { service, ride, clearRide } = useApp();
    const theme = useTheme();
    const [stars, setStars] = useState(0);
    const [comment, setComment] = useState('');

    const finish = async (submit: boolean) => {
        if (submit && ride) {
            await service.rateDriver(ride.id, stars, comment);
        }
        clearRide();
        navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    };

    const first = ride?.driver?.name.split(' ')[0] ?? rideText('yourDriver');

    return (
        <Screen alignItems='center'>
            <Avatar initials={ride?.driver?.initials ?? ''} size={88} />
            <T variant='title' textAlign='center'>{rideText('ratingQuestion', { name: first })}</T>
            <XStack gap={4}>
                {[1, 2, 3, 4, 5].map((value) => (
                    <Pressable key={value} testID={`rate-star-${value}`} accessibilityRole='button' accessibilityLabel={rideText(value === 1 ? 'oneStar' : 'starCount', { count: String(value) })} onPress={() => setStars(value)} style={{ padding: 5 }}>
                        <Icon name='star' size={46} color={value <= stars ? '#F5A623' : theme.sub.val} fill={value <= stars ? '#F5A623' : 'none'} />
                    </Pressable>
                ))}
            </XStack>
            <TextInput
                testID='rate-comment'
                accessibilityLabel={rideText('comment')}
                value={comment}
                onChangeText={setComment}
                placeholder={rideText('commentPlaceholder')}
                placeholderTextColor={theme.sub.val}
                style={{ alignSelf: 'stretch', height: 60, borderRadius: 18, backgroundColor: theme.raised.val, color: theme.text.val, paddingHorizontal: 16, fontFamily: fontFace('500'), fontSize: 16 }}
            />
            <YStack flex={1} />
            <YStack alignSelf='stretch' gap={6}>
                <Button testID='rate-submit' label={rideText('submit')} onPress={() => finish(true)} disabled={stars === 0} />
                <Button testID='rate-skip' label={rideText('skip')} kind='ghost' onPress={() => finish(false)} />
            </YStack>
        </Screen>
    );
}
