/**
 * Umami Color Palette
 * This file defines the core color constants for the app.
 * It is a pure data file and does not contain any React Hooks.
 */

const tintColorLight = "#94A378";
const tintColorDark = "#FFFDE1";

export const Colors = {
  light: {
    text: "#161E54",
    background: "#FFFDE1",
    tint: tintColorLight,
    icon: "#94A378",
    tabIconDefault: "#161E54",
    tabIconSelected: tintColorLight,
    accent: "#E67E22",
    card: "#FFFFFF",
    border: "#D1D5DB",
  },
  dark: {
    text: "#FFFDE1",
    background: "#161E54",
    tint: tintColorDark,
    icon: "#94A378",
    tabIconDefault: "#94A378",
    tabIconSelected: tintColorDark,
    accent: "#E67E22",
    // Adding missing keys to match 'light' structure for safety
    card: "#1E293B",
    border: "#334155",
  },
};
