import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, ScrollView } from 'react-native';
import { YStack } from 'tamagui';
import { placesText, savedPlaceText } from '../i18n';
import type { RootStack } from '../navigation';
import { failureText } from '../services/errors';
import type { Place } from '../services/types';
import { useApp } from '../state/AppContext';
import { Banner, Button, Field, Header, Row, Screen, T } from '../ui';

/** R31. */
export function PlacesScreen({ navigation }: NativeStackScreenProps<RootStack, 'Places'>) {
    const { service } = useApp();
    const [places, setPlaces] = useState<Place[]>();
    const [failed, setFailed] = useState(false);

    useFocusEffect(
        useCallback(() => {
            service.savedPlaces().then(setPlaces).catch(() => setFailed(true));
        }, [service])
    );

    return (
        <Screen>
            <Header title={placesText('title')} onBack={navigation.goBack} />
            {failed ? <Banner tone='danger' text={placesText('loadFailure')} /> : null}
            <ScrollView style={{ flex: 1 }}>
                {places?.length === 0 ? <T tone='$sub'>{placesText('emptyDetails')}</T> : null}
                {places?.map((place, index) => (
                    <Row
                        testID='saved-place'
                        key={place.id}
                        title={savedPlaceText(place.name, place.saved)}
                        subtitle={place.detail}
                        icon={place.saved === 'home' ? 'home' : place.saved === 'work' ? 'work' : 'pin'}
                        trailing={placesText('edit')}
                        last={index === places.length - 1}
                        onPress={() => navigation.navigate('EditPlace', { placeId: place.id })}
                    />
                ))}
            </ScrollView>
            <Button label={placesText('addPlace')} kind='second' onPress={() => navigation.navigate('EditPlace', {})} />
        </Screen>
    );
}

/** R31e, also used to add a place. */
export function EditPlaceScreen({ navigation, route }: NativeStackScreenProps<RootStack, 'EditPlace'>) {
    const { service } = useApp();
    const { placeId } = route.params;
    const [name, setName] = useState('');
    const [address, setAddress] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string>();

    useEffect(() => {
        if (placeId) {
            service.savedPlaces().then((places) => {
                const place = places.find((item) => item.id === placeId);
                setName(place?.name ?? '');
                setAddress(place?.detail ?? '');
            });
        }
    }, [service, placeId]);

    const attempt = async (action: () => Promise<unknown>, failure: string) => {
        setBusy(true);
        setError(undefined);
        try {
            await action();
            navigation.goBack();
        } catch (cause) {
            setError(failureText(cause, failure));
            setBusy(false);
        }
    };

    return (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior='padding'>
            <Screen>
                <Header title={placesText(placeId ? 'editPlace' : 'addPlace')} onBack={navigation.goBack} />
                <Field label={placesText('name')} value={name} onChangeText={setName} placeholder={placesText('nameExample')} />
                <Field label={placesText('address')} value={address} onChangeText={setAddress} placeholder={placesText('addressExample')} />
                {error ? <Banner tone='danger' text={error} /> : null}
                <YStack flex={1} />
                <Button
                    label={placesText('save')}
                    loading={busy}
                    disabled={!name.trim() || !address.trim()}
                    onPress={() => attempt(() => service.savePlace({ id: placeId, name: name.trim(), address: address.trim() }), placesText('saveFailure'))}
                />
                {placeId ? <Button label={placesText('delete')} kind='danger' disabled={busy} onPress={() => attempt(() => service.deletePlace(placeId), placesText('deleteFailure'))} /> : null}
            </Screen>
        </KeyboardAvoidingView>
    );
}
