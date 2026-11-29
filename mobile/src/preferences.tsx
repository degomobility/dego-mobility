import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import * as SecureStore from "expo-secure-store";
import { Alert, type AlertButton, type AlertOptions } from "react-native";
import { AppLanguage, translateText } from "./translations";

export type AppTheme = "dark" | "light";

interface PreferencesContextValue {
  theme: AppTheme;
  language: AppLanguage;
  ready: boolean;
  setTheme: (theme: AppTheme) => Promise<void>;
  setLanguage: (language: AppLanguage) => Promise<void>;
  translate: (text: string) => string;
  formatNumber: (value: number) => string;
  formatDecimal: (value: number, fractionDigits?: number) => string;
  formatDate: (value: string | number | Date) => string;
  formatDateTime: (value: string | number | Date) => string;
  formatTime: (value: string | number | Date) => string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function dateValue(value: string | number | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = useState<AppTheme>("dark");
  const [language, setLanguageState] = useState<AppLanguage>("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      SecureStore.getItemAsync("dego.mobile.theme"),
      SecureStore.getItemAsync("dego.mobile.language"),
    ])
      .then(([savedTheme, savedLanguage]) => {
        if (!active) return;
        if (savedTheme === "light" || savedTheme === "dark") {
          setThemeState(savedTheme);
        }
        if (savedLanguage === "en" || savedLanguage === "fr" || savedLanguage === "sw") {
          setLanguageState(savedLanguage);
        }
      })
      .catch((error: unknown) => {
        console.warn("Unable to load saved app preferences", error);
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const setTheme = useCallback(async (value: AppTheme) => {
    await SecureStore.setItemAsync("dego.mobile.theme", value);
    setThemeState(value);
  }, []);

  const setLanguage = useCallback(async (value: AppLanguage) => {
    await SecureStore.setItemAsync("dego.mobile.language", value);
    setLanguageState(value);
  }, []);

  useEffect(() => {
    activateLanguage(language);
  }, [language]);

  const translate = useCallback(
    (text: string) => translateText(text, language),
    [language],
  );
  const locale =
    language === "fr" ? "fr-FR" : language === "sw" ? "sw-TZ" : "en-US";
  const formatNumber = useCallback(
    (value: number) => new Intl.NumberFormat(locale).format(value),
    [locale],
  );
  const formatDecimal = useCallback(
    (value: number, fractionDigits = 1) =>
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
      }).format(value),
    [locale],
  );
  const formatDate = useCallback(
    (value: string | number | Date) =>
      new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(dateValue(value)),
    [locale],
  );
  const formatDateTime = useCallback(
    (value: string | number | Date) =>
      new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(dateValue(value)),
    [locale],
  );
  const formatTime = useCallback(
    (value: string | number | Date) =>
      new Intl.DateTimeFormat(locale, {
        hour: "2-digit",
        minute: "2-digit",
      }).format(dateValue(value)),
    [locale],
  );
  const value = useMemo(
    () => ({
      theme,
      language,
      ready,
      setTheme,
      setLanguage,
      translate,
      formatNumber,
      formatDecimal,
      formatDate,
      formatDateTime,
      formatTime,
    }),
    [
      theme,
      language,
      ready,
      setTheme,
      setLanguage,
      translate,
      formatNumber,
      formatDecimal,
      formatDate,
      formatDateTime,
      formatTime,
    ],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return context;
}

let activeLanguage: AppLanguage = "en";

function translateAlertButton(button: AlertButton): AlertButton {
  return {
    ...button,
    text: button.text ? translateText(button.text, activeLanguage) : button.text,
  };
}

export const LocalizedAlert = {
  alert(
    title: string,
    message?: string,
    buttons?: AlertButton[],
    options?: AlertOptions,
  ) {
    Alert.alert(
      translateText(title, activeLanguage),
      message ? translateText(message, activeLanguage) : message,
      buttons?.map(translateAlertButton),
      options,
    );
  },
};

export function activateLanguage(language: AppLanguage): void {
  activeLanguage = language;
}
