import { translate } from '@/i18n';
import type {
  CoordinateDecimalSeparator,
  CoordinateDisplayFormat,
} from '@/coordinates/CoordinatePreferencesContext';

export type CoordParseResult =
  | { ok: true; value: number | null }
  | { ok: false; message: string };

export type CoordinatePairParseResult =
  | { ok: true; latitude: number | null; longitude: number | null }
  | { ok: false; message: string };

function normalizeDecimalString(raw: string): string {
  return raw.trim().replace(',', '.');
}

export function parseOptionalLatitude(input: string): CoordParseResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }
  const value = Number(normalizeDecimalString(trimmed));
  if (!Number.isFinite(value)) {
    return { ok: false, message: translate('validation.latitudeNaN') };
  }
  if (value < -90 || value > 90) {
    return { ok: false, message: translate('validation.latitudeRange') };
  }
  return { ok: true, value };
}

export function parseOptionalLongitude(input: string): CoordParseResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }
  const value = Number(normalizeDecimalString(trimmed));
  if (!Number.isFinite(value)) {
    return { ok: false, message: translate('validation.longitudeNaN') };
  }
  if (value < -180 || value > 180) {
    return { ok: false, message: translate('validation.longitudeRange') };
  }
  return { ok: true, value };
}

type CoordComponentParseResult = { ok: true; value: number } | { ok: false; message: string };

function parseCoordinateComponent(raw: string): CoordComponentParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, message: translate('validation.coordsNeedTwo') };
  }
  const value = Number(normalizeDecimalString(trimmed));
  if (!Number.isFinite(value)) {
    return { ok: false, message: translate('validation.coordsNaN') };
  }
  return { ok: true, value };
}

function splitCoordinatePairInput(trimmed: string): string[] | null {
  if (trimmed.includes(';') || trimmed.includes('|')) {
    const delimiter = trimmed.includes(';') ? ';' : '|';
    const parts = trimmed
      .split(delimiter)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length === 2) {
      return parts;
    }
    return null;
  }

  if (trimmed.includes(',')) {
    const commaParts = trimmed
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (commaParts.length === 2) {
      return commaParts;
    }
    if (commaParts.length > 2) {
      return null;
    }
  }

  const spaceParts = trimmed.split(/[\s]+/).filter(Boolean);
  if (spaceParts.length === 2) {
    return spaceParts;
  }

  return null;
}

/** Парсит пару в десятичных градусах; в БД всегда числа. */
export function parseOptionalCoordinatePair(
  input: string,
  decimalSeparator: CoordinateDecimalSeparator = 'dot'
): CoordinatePairParseResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: true, latitude: null, longitude: null };
  }

  const parts = splitCoordinatePairInput(trimmed);
  if (!parts) {
    const exampleKey =
      decimalSeparator === 'comma'
        ? 'validation.coordsPairExampleComma'
        : 'validation.coordsPairExampleDot';
    return {
      ok: false,
      message:
        trimmed.includes(',') && !trimmed.includes(';')
          ? translate('validation.coordsPairSemicolon')
          : translate(exampleKey),
    };
  }

  const lat = parseCoordinateComponent(parts[0]);
  if (!lat.ok) {
    return { ok: false, message: lat.message };
  }
  if (lat.value < -90 || lat.value > 90) {
    return { ok: false, message: translate('validation.latitudeRange') };
  }

  const lon = parseCoordinateComponent(parts[1]);
  if (!lon.ok) {
    return { ok: false, message: lon.message };
  }
  if (lon.value < -180 || lon.value > 180) {
    return { ok: false, message: translate('validation.longitudeRange') };
  }

  return { ok: true, latitude: lat.value, longitude: lon.value };
}

function formatDecimalDegrees(
  value: number,
  separator: CoordinateDecimalSeparator,
  fractionDigits = 6
): string {
  let text = value.toFixed(fractionDigits).replace(/\.?0+$/, '');
  if (separator === 'comma') {
    text = text.replace('.', ',');
  }
  return text;
}

function formatLatitudeDms(latitude: number): string {
  const abs = Math.abs(latitude);
  const degrees = Math.floor(abs);
  const minutesTotal = (abs - degrees) * 60;
  const minutes = Math.floor(minutesTotal);
  const seconds = (minutesTotal - minutes) * 60;
  const hemisphere = latitude >= 0 ? 'N' : 'S';
  return `${degrees}°${String(minutes).padStart(2, '0')}'${seconds.toFixed(1)}" ${hemisphere}`;
}

function formatLongitudeDms(longitude: number): string {
  const abs = Math.abs(longitude);
  const degrees = Math.floor(abs);
  const minutesTotal = (abs - degrees) * 60;
  const minutes = Math.floor(minutesTotal);
  const seconds = (minutesTotal - minutes) * 60;
  const hemisphere = longitude >= 0 ? 'E' : 'W';
  return `${degrees}°${String(minutes).padStart(2, '0')}'${seconds.toFixed(1)}" ${hemisphere}`;
}

/** Строка для поля ввода (всегда десятичные градусы). */
export function formatCoordinatePairForInput(
  latitude: number | null,
  longitude: number | null,
  decimalSeparator: CoordinateDecimalSeparator = 'dot'
): string {
  if (!hasCoordinates(latitude, longitude)) {
    return '';
  }

  const latStr = formatDecimalDegrees(latitude as number, decimalSeparator);
  const lonStr = formatDecimalDegrees(longitude as number, decimalSeparator);
  const pairDelimiter = decimalSeparator === 'comma' ? '; ' : ', ';
  return `${latStr}${pairDelimiter}${lonStr}`;
}

/** Отображение на карточках (десятичные или DMS, без изменения БД). */
export function formatCoordinatesDisplayValue(
  latitude: number,
  longitude: number,
  options: {
    decimalSeparator: CoordinateDecimalSeparator;
    displayFormat: CoordinateDisplayFormat;
  }
): string {
  if (options.displayFormat === 'dms') {
    return `${formatLatitudeDms(latitude)} ${formatLongitudeDms(longitude)}`;
  }
  const latStr = formatDecimalDegrees(latitude, options.decimalSeparator);
  const lonStr = formatDecimalDegrees(longitude, options.decimalSeparator);
  const pairDelimiter = options.decimalSeparator === 'comma' ? '; ' : ', ';
  return `${latStr}${pairDelimiter}${lonStr}`;
}

export function getCoordinatePairPlaceholder(
  decimalSeparator: CoordinateDecimalSeparator
): string {
  return decimalSeparator === 'comma'
    ? translate('validation.coordsPairExampleComma')
    : translate('validation.coordsPairExampleDot');
}

export function hasCoordinates(
  latitude: number | null,
  longitude: number | null
): boolean {
  return latitude != null && longitude != null && Number.isFinite(latitude) && Number.isFinite(longitude);
}

export function getCoordinates(
  latitude: number | null,
  longitude: number | null
): { latitude: number; longitude: number } | null {
  if (!hasCoordinates(latitude, longitude)) {
    return null;
  }
  return { latitude: latitude as number, longitude: longitude as number };
}