export const themes = {
  "paper-light": "Paper Light",
  "terminal-dark": "Terminal Dark",
  "tactile-pop": "Tactile Pop",
  "editorial-warm": "Editorial Warm",
  "midnight-indigo": "Midnight Indigo",
} as const;

export type Theme = keyof typeof themes;

export const APP_CONFIG = {
  APP_ID: "92",
  APP_SLUG: "spinwheel",
  APP_NAME: "Decision & Date Night Wheel",
  APP_SHORT_NAME: "SpinWheel",
  APP_TAGLINE: "Spin a physics-weighted roulette wheel with Web Audio ticks to decide dinner, movies, or weekend trips.",
  CATEGORY: "lifestyle",
  DEFAULT_THEME: "tactile-pop" as Theme,
};
