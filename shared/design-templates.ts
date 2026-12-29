// What a project's design/styles.css can start from. The values are the ones each system
// publishes: Tailwind CSS 4.3.5, shadcn/ui's neutral theme and Material 3's baseline.
export type StyleTemplate = { id: string; name: string; detail: string; css: string };

export const STYLE_TEMPLATES: StyleTemplate[] = [
  {
    id: "plain",
    name: "Plain",
    detail: "A few neutral tokens to make your own",
    css: `:root {
  /* Colors */
  --background: #ffffff;
  --surface: #f5f5f5;
  --text: #171717;
  --muted: #6b6b6b;
  --border: #e2e2e2;
  --primary: #171717;
  --on-primary: #ffffff;
  --danger: #b3261e;

  /* Type */
  --font: system-ui, sans-serif;
  --text-small: 13px;
  --text-title: 24px;

  /* Corners */
  --radius-control: 8px;
  --radius-card: 12px;
}

/* The page itself. */
body {
  background: var(--background);
  color: var(--text);
  font: 16px/1.5 var(--font);
}
`,
  },
  {
    id: "tailwind",
    name: "Tailwind CSS",
    detail: "Its colors, type scale, corners and shadows",
    css: `:root {
  /* Colors */
  --color-white: #fff;
  --color-black: #000;
  --color-neutral-50: oklch(98.5% 0 none);
  --color-neutral-100: oklch(97% 0 none);
  --color-neutral-200: oklch(92.2% 0 none);
  --color-neutral-300: oklch(87% 0 none);
  --color-neutral-400: oklch(70.8% 0 none);
  --color-neutral-500: oklch(55.6% 0 none);
  --color-neutral-600: oklch(43.9% 0 none);
  --color-neutral-700: oklch(37.1% 0 none);
  --color-neutral-800: oklch(26.9% 0 none);
  --color-neutral-900: oklch(20.5% 0 none);
  --color-neutral-950: oklch(14.5% 0 none);
  --color-blue-50: oklch(97% 0.014 254.604);
  --color-blue-100: oklch(93.2% 0.032 255.585);
  --color-blue-200: oklch(88.2% 0.059 254.128);
  --color-blue-300: oklch(80.9% 0.105 251.813);
  --color-blue-400: oklch(70.7% 0.165 254.624);
  --color-blue-500: oklch(62.3% 0.214 259.815);
  --color-blue-600: oklch(54.6% 0.245 262.881);
  --color-blue-700: oklch(48.8% 0.243 264.376);
  --color-blue-800: oklch(42.4% 0.199 265.638);
  --color-blue-900: oklch(37.9% 0.146 265.522);
  --color-blue-950: oklch(28.2% 0.091 267.935);
  --color-green-50: oklch(98.2% 0.018 155.826);
  --color-green-100: oklch(96.2% 0.044 156.743);
  --color-green-200: oklch(92.5% 0.084 155.995);
  --color-green-300: oklch(87.1% 0.15 154.449);
  --color-green-400: oklch(79.2% 0.209 151.711);
  --color-green-500: oklch(72.3% 0.219 149.579);
  --color-green-600: oklch(62.7% 0.194 149.214);
  --color-green-700: oklch(52.7% 0.154 150.069);
  --color-green-800: oklch(44.8% 0.119 151.328);
  --color-green-900: oklch(39.3% 0.095 152.535);
  --color-green-950: oklch(26.6% 0.065 152.934);
  --color-amber-50: oklch(98.7% 0.022 95.277);
  --color-amber-100: oklch(96.2% 0.059 95.617);
  --color-amber-200: oklch(92.4% 0.12 95.746);
  --color-amber-300: oklch(87.9% 0.169 91.605);
  --color-amber-400: oklch(82.8% 0.189 84.429);
  --color-amber-500: oklch(76.9% 0.188 70.08);
  --color-amber-600: oklch(66.6% 0.179 58.318);
  --color-amber-700: oklch(55.5% 0.163 48.998);
  --color-amber-800: oklch(47.3% 0.137 46.201);
  --color-amber-900: oklch(41.4% 0.112 45.904);
  --color-amber-950: oklch(27.9% 0.077 45.635);
  --color-red-50: oklch(97.1% 0.013 17.38);
  --color-red-100: oklch(93.6% 0.032 17.717);
  --color-red-200: oklch(88.5% 0.062 18.334);
  --color-red-300: oklch(80.8% 0.114 19.571);
  --color-red-400: oklch(70.4% 0.191 22.216);
  --color-red-500: oklch(63.7% 0.237 25.331);
  --color-red-600: oklch(57.7% 0.245 27.325);
  --color-red-700: oklch(50.5% 0.213 27.518);
  --color-red-800: oklch(44.4% 0.177 26.899);
  --color-red-900: oklch(39.6% 0.141 25.723);
  --color-red-950: oklch(25.8% 0.092 26.042);

  /* Type */
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', 'Noto Sans', Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji';
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;
  --text-3xl: 1.875rem;
  --text-4xl: 2.25rem;
  --font-weight-normal: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;

  /* Spacing */
  --spacing: 0.25rem;

  /* Corners */
  --radius-sm: 0.25rem;
  --radius-md: 0.375rem;
  --radius-lg: 0.5rem;
  --radius-xl: 0.75rem;
  --radius-2xl: 1rem;

  /* Shadows */
  --shadow-xs: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-sm: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  --shadow-xl: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
}

/* The page itself. */
body {
  background: var(--color-white);
  color: var(--color-neutral-950);
  font: 16px/1.5 var(--font-sans);
}
`,
  },
  {
    id: "shadcn",
    name: "shadcn/ui",
    detail: "Its color names, in light and dark",
    css: `:root {
  color-scheme: light dark;

  /* Colors */
  --background: light-dark(oklch(1 0 0), oklch(0.145 0 0));
  --foreground: light-dark(oklch(0.145 0 0), oklch(0.985 0 0));
  --card: light-dark(oklch(1 0 0), oklch(0.205 0 0));
  --card-foreground: light-dark(oklch(0.145 0 0), oklch(0.985 0 0));
  --popover: light-dark(oklch(1 0 0), oklch(0.205 0 0));
  --popover-foreground: light-dark(oklch(0.145 0 0), oklch(0.985 0 0));
  --primary: light-dark(oklch(0.205 0 0), oklch(0.922 0 0));
  --primary-foreground: light-dark(oklch(0.985 0 0), oklch(0.205 0 0));
  --secondary: light-dark(oklch(0.97 0 0), oklch(0.269 0 0));
  --secondary-foreground: light-dark(oklch(0.205 0 0), oklch(0.985 0 0));
  --muted: light-dark(oklch(0.97 0 0), oklch(0.269 0 0));
  --muted-foreground: light-dark(oklch(0.556 0 0), oklch(0.708 0 0));
  --accent: light-dark(oklch(0.97 0 0), oklch(0.269 0 0));
  --accent-foreground: light-dark(oklch(0.205 0 0), oklch(0.985 0 0));
  --destructive: light-dark(oklch(0.577 0.245 27.325), oklch(0.704 0.191 22.216));
  --border: light-dark(oklch(0.922 0 0), oklch(1 0 0 / 10%));
  --input: light-dark(oklch(0.922 0 0), oklch(1 0 0 / 15%));
  --ring: light-dark(oklch(0.708 0 0), oklch(0.556 0 0));
  --chart-1: oklch(0.87 0 0);
  --chart-2: oklch(0.556 0 0);
  --chart-3: oklch(0.439 0 0);
  --chart-4: oklch(0.371 0 0);
  --chart-5: oklch(0.269 0 0);

  /* Type */
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', 'Noto Sans', Arial, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji';
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;

  /* Corners */
  --radius: 0.625rem;
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);

  /* Shadows */
  --shadow-xs: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --shadow-sm: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
  --shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
  --shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
}

/* The page itself. */
body {
  background: var(--background);
  color: var(--foreground);
  font: 16px/1.5 var(--font-sans);
}
`,
  },
  {
    id: "material",
    name: "Material 3",
    detail: "Google's color roles and corners, in light and dark",
    css: `:root {
  color-scheme: light dark;

  /* Colors */
  --md-sys-color-primary: light-dark(#6750a4, #d0bcff);
  --md-sys-color-on-primary: light-dark(#fff, #381e72);
  --md-sys-color-primary-container: light-dark(#eaddff, #4f378b);
  --md-sys-color-on-primary-container: light-dark(#21005d, #eaddff);
  --md-sys-color-secondary: light-dark(#625b71, #ccc2dc);
  --md-sys-color-on-secondary: light-dark(#fff, #332d41);
  --md-sys-color-secondary-container: light-dark(#e8def8, #4a4458);
  --md-sys-color-on-secondary-container: light-dark(#1d192b, #e8def8);
  --md-sys-color-tertiary: light-dark(#7d5260, #efb8c8);
  --md-sys-color-on-tertiary: light-dark(#fff, #492532);
  --md-sys-color-tertiary-container: light-dark(#ffd8e4, #633b48);
  --md-sys-color-on-tertiary-container: light-dark(#31111d, #ffd8e4);
  --md-sys-color-error: light-dark(#b3261e, #f2b8b5);
  --md-sys-color-on-error: light-dark(#fff, #601410);
  --md-sys-color-error-container: light-dark(#f9dedc, #8c1d18);
  --md-sys-color-on-error-container: light-dark(#410e0b, #f9dedc);
  --md-sys-color-surface: light-dark(#fef7ff, #141218);
  --md-sys-color-on-surface: light-dark(#1d1b20, #e6e0e9);
  --md-sys-color-on-surface-variant: light-dark(#49454f, #cac4d0);
  --md-sys-color-surface-container-lowest: light-dark(#fff, #0f0d13);
  --md-sys-color-surface-container-low: light-dark(#f7f2fa, #1d1b20);
  --md-sys-color-surface-container: light-dark(#f3edf7, #211f26);
  --md-sys-color-surface-container-high: light-dark(#ece6f0, #2b2930);
  --md-sys-color-surface-container-highest: light-dark(#e6e0e9, #36343b);
  --md-sys-color-outline: light-dark(#79747e, #938f99);
  --md-sys-color-outline-variant: light-dark(#cac4d0, #49454f);
  --md-sys-color-inverse-surface: light-dark(#322f35, #e6e0e9);
  --md-sys-color-inverse-on-surface: light-dark(#f5eff7, #322f35);
  --md-sys-color-inverse-primary: light-dark(#d0bcff, #6750a4);

  /* Type */
  --md-ref-typeface-plain: Roboto, system-ui, sans-serif;

  /* Corners */
  --md-sys-shape-corner-extra-small: 4px;
  --md-sys-shape-corner-small: 8px;
  --md-sys-shape-corner-medium: 12px;
  --md-sys-shape-corner-large: 16px;
  --md-sys-shape-corner-extra-large: 28px;
  --md-sys-shape-corner-full: 9999px;
}

/* The page itself. */
body {
  background: var(--md-sys-color-surface);
  color: var(--md-sys-color-on-surface);
  font: 16px/1.5 var(--md-ref-typeface-plain);
}
`,
  },
];
