import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type CoordinateDecimalSeparator = 'dot' | 'comma';
export type CoordinateDisplayFormat = 'decimal' | 'dms';

export type CoordinatePreferences = {
  decimalSeparator: CoordinateDecimalSeparator;
  displayFormat: CoordinateDisplayFormat;
};

const STORAGE_DECIMAL = '@gonext/coordDecimalSep';
const STORAGE_DISPLAY = '@gonext/coordDisplayFormat';

const DEFAULT_PREFERENCES: CoordinatePreferences = {
  decimalSeparator: 'dot',
  displayFormat: 'decimal',
};

type CoordinatePreferencesContextValue = CoordinatePreferences & {
  setDecimalSeparator: (value: CoordinateDecimalSeparator) => void;
  setDisplayFormat: (value: CoordinateDisplayFormat) => void;
};

const CoordinatePreferencesContext = createContext<CoordinatePreferencesContextValue | null>(null);

export function useCoordinatePreferences(): CoordinatePreferencesContextValue {
  const value = useContext(CoordinatePreferencesContext);
  if (!value) {
    throw new Error('useCoordinatePreferences must be used within CoordinatePreferencesProvider');
  }
  return value;
}

type CoordinatePreferencesProviderProps = {
  children: ReactNode;
};

export function CoordinatePreferencesProvider({ children }: CoordinatePreferencesProviderProps) {
  const [prefs, setPrefs] = useState<CoordinatePreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    void (async () => {
      try {
        const [sep, display] = await Promise.all([
          AsyncStorage.getItem(STORAGE_DECIMAL),
          AsyncStorage.getItem(STORAGE_DISPLAY),
        ]);
        setPrefs({
          decimalSeparator: sep === 'comma' ? 'comma' : 'dot',
          displayFormat: display === 'dms' ? 'dms' : 'decimal',
        });
      } catch {
        // значения по умолчанию
      }
    })();
  }, []);

  const setDecimalSeparator = useCallback((decimalSeparator: CoordinateDecimalSeparator) => {
    setPrefs((prev) => ({ ...prev, decimalSeparator }));
    void AsyncStorage.setItem(STORAGE_DECIMAL, decimalSeparator);
  }, []);

  const setDisplayFormat = useCallback((displayFormat: CoordinateDisplayFormat) => {
    setPrefs((prev) => ({ ...prev, displayFormat }));
    void AsyncStorage.setItem(STORAGE_DISPLAY, displayFormat);
  }, []);

  const contextValue = useMemo(
    () => ({
      ...prefs,
      setDecimalSeparator,
      setDisplayFormat,
    }),
    [prefs, setDecimalSeparator, setDisplayFormat]
  );

  return (
    <CoordinatePreferencesContext.Provider value={contextValue}>
      {children}
    </CoordinatePreferencesContext.Provider>
  );
}