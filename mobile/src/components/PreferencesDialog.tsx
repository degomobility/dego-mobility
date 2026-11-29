import React, { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
} from "react-native";
import {
  AppText,
  AppTouchableOpacity,
  AppView,
} from "./ThemedNative";
import { usePreferences } from "../preferences";
import type { AppTheme } from "../preferences";
import type { AppLanguage } from "../translations";

const languageNames: { value: AppLanguage; label: string }[] = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "sw", label: "Kiswahili" },
];

export function PreferencesDialog({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { theme, language, setTheme, setLanguage, translate } = usePreferences();
  const [error, setError] = useState("");

  async function changeTheme(value: AppTheme) {
    setError("");
    try {
      await setTheme(value);
    } catch {
      setError(translate("Unable to save your preferences."));
    }
  }

  async function changeLanguage(value: AppLanguage) {
    setError("");
    try {
      await setLanguage(value);
    } catch {
      setError(translate("Unable to save your preferences."));
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <AppView style={styles.sheet}>
        <AppView style={styles.heading}>
          <AppText style={styles.title}>App preferences</AppText>
          <AppTouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Close preferences"
            onPress={onClose}
            style={styles.closeButton}
          >
            <AppText style={styles.closeText}>×</AppText>
          </AppTouchableOpacity>
        </AppView>

        <AppText style={styles.label}>Appearance</AppText>
        <AppView style={styles.optionRow}>
          {(["light", "dark"] as const).map((value) => (
            <AppTouchableOpacity
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: theme === value }}
              onPress={() => changeTheme(value)}
              style={[styles.option, theme === value && styles.selected]}
            >
              <AppText style={[styles.optionText, theme === value && styles.selectedText]}>
                {value === "light" ? "Light mode" : "Dark mode"}
              </AppText>
            </AppTouchableOpacity>
          ))}
        </AppView>

        <AppText style={styles.label}>Language</AppText>
        <AppView style={styles.languageList}>
          {languageNames.map((item) => (
            <AppTouchableOpacity
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{ selected: language === item.value }}
              onPress={() => changeLanguage(item.value)}
              style={[styles.languageOption, language === item.value && styles.selected]}
            >
              <AppText
                style={[
                  styles.optionText,
                  language === item.value && styles.selectedText,
                ]}
              >
                {item.label}
              </AppText>
            </AppTouchableOpacity>
          ))}
        </AppView>

        {!!error && <AppText style={styles.error}>{error}</AppText>}
      </AppView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    position: "absolute",
    left: 18,
    right: 18,
    top: "25%",
    borderRadius: 18,
    padding: 20,
    backgroundColor: "#171e22",
    borderColor: "#34434a",
    borderWidth: 1,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  title: { color: "#f4f8f9", fontSize: 20, fontWeight: "900" },
  closeButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  closeText: { color: "#a9b9be", fontSize: 28, lineHeight: 32 },
  label: { color: "#a9b9be", fontSize: 12, fontWeight: "800", marginBottom: 8 },
  optionRow: { flexDirection: "row", gap: 10, marginBottom: 18 },
  option: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#34434a",
    borderRadius: 10,
    backgroundColor: "#10171b",
  },
  languageList: { gap: 8 },
  languageOption: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: "#34434a",
    borderRadius: 10,
    backgroundColor: "#10171b",
  },
  selected: { borderColor: "#00d4ed", backgroundColor: "#07313a" },
  optionText: { color: "#dce8ea", fontSize: 14, fontWeight: "700" },
  selectedText: { color: "#00d4ed" },
  error: { color: "#ff8992", marginTop: 12, fontSize: 12 },
});
