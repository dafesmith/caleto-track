/**
 * Caleto Track theme: dark background, Caleto orange accent.
 *
 * Upstream Dub is a light UI built from Tailwind's white/black/neutral
 * classes. Instead of editing hundreds of components, the Caleto build
 * remaps those palette colours here so the whole app turns dark.
 * To go back to the light upstream look, remove `caletoColors` from
 * tailwind.config.ts and the :root block in themes.css.
 *
 * Brand colours are mirrored from packages/utils/src/constants/brand.ts.
 */
const darkScale = {
  50: "#141417",
  100: "#1B1B1F",
  150: "#212126",
  200: "#26262B",
  300: "#34343A",
  400: "#5A5A63",
  500: "#8A8A94",
  600: "#A3A3AD",
  700: "#C4C4CC",
  800: "#E2E2E8",
  900: "#F4F4F6",
  950: "#FFFFFF",
};

export const caletoColors = {
  // "white" surfaces become dark cards, "black" text becomes light
  white: "#141417",
  black: "#F4F4F6",
  neutral: darkScale,
  gray: darkScale,
  // Caleto orange, usable as bg-caleto / text-caleto etc.
  caleto: {
    DEFAULT: "#FF4D18",
    hover: "#E63F0D",
    bg: "#0B0B0D",
    surface: "#141417",
    ink: "#FFFFFF",
  },
};
