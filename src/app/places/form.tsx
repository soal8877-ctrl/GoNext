import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Snackbar, Switch, Text, TextInput } from 'react-native-paper';
import { type Href, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useTranslation } from 'react-i18next';

import { ScreenShell } from '@/components/ScreenShell';
import { ScreenLoading } from '@/components/ScreenStatus';
import { screenPadding } from '@/constants/screen';
import { useCoordinatePreferences } from '@/coordinates/CoordinatePreferencesContext';
import {
  formatCoordinatePairForInput,
  getCoordinatePairPlaceholder,
  parseOptionalCoordinatePair,
} from '@/utils/coordinates';
import { addPlaceToTrip } from '@/repositories/tripPlaces';
import { createPlace, getPlaceById, updatePlace } from '@/repositories/places';

export default function PlaceFormScreen() {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const { decimalSeparator } = useCoordinatePreferences();
  const { id, tripId: tripIdParam } = useLocalSearchParams<{ id?: string; tripId?: string }>();
  const placeId = id ? Number(id) : null;
  const isEdit = placeId != null && Number.isFinite(placeId);
  const attachTripId =
    tripIdParam != null && Number.isFinite(Number(tripIdParam)) ? Number(tripIdParam) : null;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [visitLater, setVisitLater] = useState(false);
  const [liked, setLiked] = useState(false);
  const [coordinatesText, setCoordinatesText] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const loadPlace = useCallback(async () => {
    if (!isEdit || placeId == null) {
      return;
    }
    setLoading(true);
    const place = await getPlaceById(db, placeId);
    if (!place) {
      setError(t('places.notFoundLoad'));
      setLoading(false);
      return;
    }
    setName(place.name);
    setDescription(place.description);
    setVisitLater(place.visitLater);
    setLiked(place.liked);
    setCoordinatesText(formatCoordinatePairForInput(place.latitude, place.longitude, decimalSeparator));
    setLoading(false);
  }, [db, decimalSeparator, isEdit, placeId, t]);

  useFocusEffect(
    useCallback(() => {
      void loadPlace();
    }, [loadPlace])
  );

  const save = async () => {
    setFieldError(null);
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFieldError(t('places.nameRequired'));
      return;
    }

    const coords = parseOptionalCoordinatePair(coordinatesText, decimalSeparator);
    if (!coords.ok) {
      setFieldError(coords.message);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        description: description.trim(),
        visitLater,
        liked,
        latitude: coords.latitude,
        longitude: coords.longitude,
      };

      if (isEdit && placeId != null) {
        const updated = await updatePlace(db, placeId, payload);
        if (!updated) {
          setError(t('common.saveFailed'));
          return;
        }
        router.replace(`/places/${placeId}` as Href);
      } else {
        const created = await createPlace(db, payload);
        if (attachTripId != null) {
          await addPlaceToTrip(db, { tripId: attachTripId, placeId: created.id });
          router.replace(`/trips/${attachTripId}` as Href);
        } else {
          router.replace(`/places/${created.id}` as Href);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.saveError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenShell title={isEdit ? t('places.formEdit') : t('places.formNew')} showBack>
      {loading ? (
        <ScreenLoading />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <>
            <TextInput
              label={t('places.fieldName')}
              value={name}
              onChangeText={setName}
              variant="outlined"
              error={Boolean(fieldError)}
            />
            <TextInput
              label={t('places.fieldDescription')}
              value={description}
              onChangeText={setDescription}
              variant="outlined"
              multiline
              numberOfLines={4}
            />
            <View style={styles.switchRow}>
              <Text variant="bodyLarge">{t('places.wantVisit')}</Text>
              <Switch value={visitLater} onValueChange={setVisitLater} />
            </View>
            <View style={styles.switchRow}>
              <Text variant="bodyLarge">{t('places.liked')}</Text>
              <Switch value={liked} onValueChange={setLiked} />
            </View>
            <TextInput
              label={t('places.fieldCoords')}
              value={coordinatesText}
              onChangeText={setCoordinatesText}
              variant="outlined"
              placeholder={getCoordinatePairPlaceholder(decimalSeparator)}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {fieldError ? (
              <Text variant="bodySmall" style={styles.fieldError}>
                {fieldError}
              </Text>
            ) : null}
            <Button mode="filled" onPress={() => void save()} loading={saving} disabled={saving}>
              {t('common.save')}
            </Button>
          </>
        </ScrollView>
      )}
      <Snackbar visible={error != null} onDismiss={() => setError(null)} duration={4000}>
        {error}
      </Snackbar>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: screenPadding,
    gap: 12,
    paddingBottom: 32,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldError: {
    color: '#B3261E',
  },
});