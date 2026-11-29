import React, { createContext, useContext } from "react";
import {
  ActivityIndicator as NativeActivityIndicator,
  ScrollView as NativeScrollView,
  Switch as NativeSwitch,
  Text as NativeText,
  TextInput as NativeTextInput,
  TouchableOpacity as NativeTouchableOpacity,
  View as NativeView,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
  type StyleProp,
} from "react-native";
import { usePreferences, type AppTheme } from "../preferences";

const ForegroundContext = createContext<"dark" | "light">("dark");

function rgb(value: string): [number, number, number] | null {
  const normalized = value.trim().toLowerCase();
  if (normalized === "white") return [255, 255, 255];
  if (normalized === "black") return [0, 0, 0];
  const hex = normalized.replace(/^#/, "");
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(hex)) return null;
  const full = hex.length === 3
    ? hex.split("").map((part) => part + part).join("")
    : hex;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function mixColor(value: string, target: number, amount: number): string {
  const channels = rgb(value);
  if (!channels) return value;
  const hex = channels
    .map((channel) =>
      Math.round(channel + (target - channel) * amount)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
  return `#${hex}`;
}

function luminance(value: string): number {
  const channels = rgb(value);
  if (!channels) return 1;
  const linear = channels.map((channel) => {
    const component = channel / 255;
    return component <= 0.04045
      ? component / 12.92
      : ((component + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function themedColor(value: unknown, property: string, theme: AppTheme): unknown {
  if (theme === "dark" || typeof value !== "string" || !rgb(value)) return value;
  const brightness = luminance(value);
  if (property === "backgroundColor") {
    if (brightness < 0.25) {
      const channels = rgb(value)!;
      const average = (channels[0] + channels[1] + channels[2]) / 3;
      const saturation =
        (Math.max(...channels) - Math.min(...channels)) / Math.max(...channels, 1);
      if (saturation > 0.38 && average > 80) return value;
      if (saturation > 0.2) return mixColor(value, 255, 0.86);
      if (average < 25) return "#f4f7f8";
      if (average < 35) return "#e9eff1";
      if (average < 46) return "#dfe7ea";
      return "#d5dfe2";
    }
    return value;
  }
  if (
    property === "borderColor" ||
    property === "borderTopColor" ||
    property === "borderBottomColor" ||
    property === "borderLeftColor" ||
    property === "borderRightColor"
  ) {
    return brightness < 0.42
      ? mixColor(value, 255, 0.66)
      : brightness > 0.9
        ? "#cbd5d9"
        : value;
  }
  if (
    property === "color" ||
    property === "placeholderTextColor" ||
    property === "tintColor"
  ) {
    if (brightness > 0.75) return mixColor(value, 24, 0.82);
    if (brightness > 0.32) return mixColor(value, 18, 0.48);
  }
  return value;
}

function themedStyle(
  style: unknown,
  theme: AppTheme,
): Record<string, unknown> | undefined {
  const flattened = StyleSheet.flatten(style as StyleProp<ViewStyle>);
  if (!flattened) return undefined;
  const result: Record<string, unknown> = { ...flattened };
  for (const [property, value] of Object.entries(result)) {
    if (typeof value === "string" && property.toLowerCase().includes("color")) {
      result[property] = themedColor(value, property, theme);
    }
  }
  return result;
}

function foregroundForBackground(
  backgroundColor: unknown,
  theme: AppTheme,
  inherited: "dark" | "light",
): "dark" | "light" {
  if (theme !== "light" || typeof backgroundColor !== "string") {
    return inherited;
  }
  const adapted = themedColor(backgroundColor, "backgroundColor", theme);
  return typeof adapted === "string" && luminance(adapted) < 0.3
    ? "light"
    : "dark";
}

function themedProps<T extends object>(props: T, theme: AppTheme): T {
  const result = Object.assign({}, props) as Record<string, unknown>;
  for (const key of ["placeholderTextColor", "thumbColor"]) {
    result[key] = themedColor(result[key], key, theme);
  }
  const trackColor = result.trackColor;
  if (trackColor && typeof trackColor === "object") {
    result.trackColor = Object.fromEntries(
      Object.entries(trackColor).map(([key, color]) => [
        key,
        themedColor(color, "backgroundColor", theme),
      ]),
    );
  }
  return result as unknown as T;
}

export function AppView({
  ref,
  style,
  ...props
}: React.ComponentProps<typeof NativeView>) {
  const { theme } = usePreferences();
  const inheritedForeground = useContext(ForegroundContext);
  const flattened = StyleSheet.flatten(style as StyleProp<ViewStyle>);
  const foreground = foregroundForBackground(
    flattened?.backgroundColor,
    theme,
    inheritedForeground,
  );
  return (
    <ForegroundContext.Provider value={foreground}>
      <NativeView
        {...props}
        ref={ref}
        style={themedStyle(style, theme) as StyleProp<ViewStyle>}
      />
    </ForegroundContext.Provider>
  );
}

export function AppText({
  ref,
  children,
  style,
  accessibilityLabel,
  accessibilityHint,
  ...props
}: React.ComponentProps<typeof NativeText>) {
  const { theme, translate } = usePreferences();
  const foreground = useContext(ForegroundContext);
  const localizedChildren = React.Children.map(children, (child) =>
    typeof child === "string" ? translate(child) : child,
  );
  const adjustedStyle = themedStyle(style, theme);
  const originalTextStyle = StyleSheet.flatten(style as StyleProp<TextStyle>);
  if (
    theme === "light" &&
    foreground === "light" &&
    typeof originalTextStyle?.color === "string" &&
    luminance(originalTextStyle.color) > 0.75 &&
    adjustedStyle
  ) {
    adjustedStyle.color = "#ffffff";
  }
  return (
    <NativeText
      {...props}
      ref={ref}
      accessibilityLabel={
        accessibilityLabel ? translate(accessibilityLabel) : accessibilityLabel
      }
      accessibilityHint={
        accessibilityHint ? translate(accessibilityHint) : accessibilityHint
      }
      style={adjustedStyle as StyleProp<TextStyle>}
    >
      {localizedChildren}
    </NativeText>
  );
}

export function AppTextInput({
  ref,
  style,
  placeholder,
  accessibilityLabel,
  accessibilityHint,
  ...props
}: React.ComponentProps<typeof NativeTextInput>) {
  const { theme, translate } = usePreferences();
  const adjusted = themedProps(props, theme);
  return (
    <NativeTextInput
      {...adjusted}
      ref={ref}
      accessibilityLabel={
        accessibilityLabel ? translate(accessibilityLabel) : accessibilityLabel
      }
      accessibilityHint={
        accessibilityHint ? translate(accessibilityHint) : accessibilityHint
      }
      placeholder={placeholder ? translate(placeholder) : placeholder}
      style={themedStyle(style, theme) as StyleProp<TextStyle>}
    />
  );
}

export function AppTouchableOpacity({
  ref,
  style,
  accessibilityLabel,
  accessibilityHint,
  ...props
}: React.ComponentProps<typeof NativeTouchableOpacity>) {
  const { theme, translate } = usePreferences();
  const inheritedForeground = useContext(ForegroundContext);
  const flattened = StyleSheet.flatten(style as StyleProp<ViewStyle>);
  const foreground = foregroundForBackground(
    flattened?.backgroundColor,
    theme,
    inheritedForeground,
  );
  return (
    <ForegroundContext.Provider value={foreground}>
      <NativeTouchableOpacity
        {...props}
        ref={ref}
        accessibilityLabel={
          accessibilityLabel ? translate(accessibilityLabel) : accessibilityLabel
        }
        accessibilityHint={
          accessibilityHint ? translate(accessibilityHint) : accessibilityHint
        }
        style={themedStyle(style, theme) as StyleProp<ViewStyle>}
      />
    </ForegroundContext.Provider>
  );
}

export function AppScrollView({
  ref,
  style,
  contentContainerStyle,
  ...props
}: React.ComponentProps<typeof NativeScrollView>) {
  const { theme } = usePreferences();
  return (
    <NativeScrollView
      {...props}
      ref={ref}
      style={themedStyle(style, theme) as StyleProp<ViewStyle>}
      contentContainerStyle={
        themedStyle(contentContainerStyle, theme) as StyleProp<ViewStyle>
      }
    />
  );
}

export function AppActivityIndicator({
  ref,
  color,
  style,
  ...props
}: React.ComponentProps<typeof NativeActivityIndicator>) {
  const { theme } = usePreferences();
  return (
    <NativeActivityIndicator
      {...props}
      ref={ref}
      color={themedColor(color, "color", theme) as string}
      style={themedStyle(style, theme) as StyleProp<ViewStyle>}
    />
  );
}

export function AppSwitch({
  ref,
  ...props
}: React.ComponentProps<typeof NativeSwitch>) {
  const { theme } = usePreferences();
  return <NativeSwitch {...themedProps(props, theme)} ref={ref} />;
}
