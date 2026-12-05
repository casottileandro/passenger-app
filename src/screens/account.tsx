import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Linking, ScrollView } from 'react-native';
import { YStack } from 'tamagui';
import { branding as brand } from '../branding';
import { accountText, type AccountMessage } from '../i18n';
import type { RootStack } from '../navigation';
import { failureText } from '../services/errors';
import { getBuildExtensions } from '../extensions/build-extensions';
import { useApp, type Appearance } from '../state/AppContext';
import { Banner, Button, Field, Header, Row, Screen, T } from '../ui';

const APPEARANCES: { value: Appearance; label: AccountMessage }[] = [
    { value: 'system', label: 'deviceAppearance' },
    { value: 'light', label: 'light' },
    { value: 'dark', label: 'dark' },
];

/** R32, plus the way into trips, saved places and help. */
export function AccountScreen({ navigation }: NativeStackScreenProps<RootStack, 'Account'>) {
    const { profile, signOut, appearance, setAppearance } = useApp();
    if (!profile) {
        return null;
    }
    const current = APPEARANCES.findIndex((item) => item.value === appearance);
    const next = APPEARANCES[(current + 1) % APPEARANCES.length];
    return (
        <Screen>
            <Header title={accountText('title')} onBack={navigation.goBack} />
            <ScrollView style={{ flex: 1 }}>
                <Row testID='account-profile' title={`${profile.firstName} ${profile.lastName}`.trim()} subtitle={profile.phone} icon='user' trailing={accountText('edit')} onPress={() => navigation.navigate('EditProfile')} />
                <Row testID='account-trips' title={accountText('trips')} subtitle={accountText('tripsDetails')} icon='clock' onPress={() => navigation.navigate('Trips')} />
                <Row testID='account-places' title={accountText('places')} subtitle={accountText('placesDetails')} icon='pin' onPress={() => navigation.navigate('Places')} />
                {brand.appearance.allowUserToggle ? <Row title={accountText('appearance')} subtitle={accountText(APPEARANCES[current].label)} icon='moon' trailing={accountText('change')} onPress={() => setAppearance(next.value)} /> : null}
                {getBuildExtensions().accountLinks?.map((link) => <Row key={link.route} title={link.label} subtitle={link.subtitle} icon='star' onPress={() => navigation.navigate(link.route as never)} />)}
                <Row testID='account-help' title={accountText('help')} subtitle={accountText('contactBrand', { brand: brand.name })} icon='help' onPress={() => navigation.navigate('Help')} />
                <Row title={accountText('deleteAccount')} subtitle={accountText('deleteDetails')} icon='trash' danger last onPress={() => navigation.navigate('DeleteAccount')} />
            </ScrollView>
            <Button testID='account-sign-out' label={accountText('signOut')} kind='second' onPress={signOut} />
        </Screen>
    );
}

export function EditProfileScreen({ navigation }: NativeStackScreenProps<RootStack, 'EditProfile'>) {
    const { profile, updateProfile } = useApp();
    const [firstName, setFirstName] = useState(profile?.firstName ?? '');
    const [lastName, setLastName] = useState(profile?.lastName ?? '');
    const [email, setEmail] = useState(profile?.email ?? '');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string>();

    if (!profile) {
        return null;
    }

    const save = async () => {
        setBusy(true);
        setError(undefined);
        try {
            await updateProfile({ ...profile, firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() || undefined });
            navigation.goBack();
        } catch {
            setError(accountText('saveFailure'));
            setBusy(false);
        }
    };

    return (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior='padding'>
            <Screen>
                <Header title={accountText('profileTitle')} onBack={navigation.goBack} />
                <Field label={accountText('firstName')} value={firstName} onChangeText={setFirstName} textContentType='givenName' />
                <Field label={accountText('lastName')} value={lastName} onChangeText={setLastName} textContentType='familyName' />
                <Field label={accountText('optionalEmail')} value={email} onChangeText={setEmail} keyboardType='email-address' autoCapitalize='none' autoCorrect={false} textContentType='emailAddress' />
                <Field label={accountText('phone')} value={profile.phone} editable={false} />
                {error ? <Banner tone='danger' text={error} /> : null}
                <YStack flex={1} />
                <Button label={accountText('save')} onPress={save} loading={busy} disabled={!firstName.trim()} />
            </Screen>
        </KeyboardAvoidingView>
    );
}

/** R32d. */
export function DeleteAccountScreen({ navigation }: NativeStackScreenProps<RootStack, 'DeleteAccount'>) {
    const { deleteAccount } = useApp();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string>();

    const confirm = async () => {
        setBusy(true);
        setError(undefined);
        try {
            await deleteAccount();
        } catch (cause) {
            setError(failureText(cause, accountText('deleteFailure')));
            setBusy(false);
        }
    };

    return (
        <Screen>
            <Header title={accountText('deleteQuestion')} onBack={navigation.goBack} />
            <T tone='$sub'>{accountText('deleteWarning')}</T>
            {error ? <Banner tone='danger' text={error} /> : null}
            <YStack flex={1} />
            <Button label={accountText('deleteAccount')} kind='danger' onPress={confirm} loading={busy} />
            <Button label={accountText('keepAccount')} kind='second' onPress={navigation.goBack} disabled={busy} />
        </Screen>
    );
}

/** R33. From the operator's ride settings, else their brand file. */
export function HelpScreen({ navigation }: NativeStackScreenProps<RootStack, 'Help'>) {
    const { contacts } = useApp();
    const { supportPhone: phone, supportEmail: email } = contacts;
    const termsUrl = brand.support?.termsUrl;
    return (
        <Screen>
            <Header title={accountText('help')} onBack={navigation.goBack} />
            <T tone='$sub'>{accountText('helpIntro', { brand: brand.name })}</T>
            <ScrollView style={{ flex: 1 }}>
                {phone ? <Row testID='help-call' title={accountText('callBrand', { brand: brand.name })} subtitle={phone} icon='phone' onPress={() => Linking.openURL(`tel:${phone}`)} /> : null}
                {email ? <Row title={accountText('emailSupport')} subtitle={email} icon='mail' onPress={() => Linking.openURL(`mailto:${email}`)} /> : null}
                <Row title={accountText('lostItem')} subtitle={accountText('pastTripHelp')} icon='car' onPress={() => navigation.navigate('Trips')} />
                {termsUrl ? <Row title={accountText('termsPrivacy')} icon='doc' onPress={() => Linking.openURL(termsUrl)} last /> : null}
            </ScrollView>
        </Screen>
    );
}
