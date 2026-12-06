export const FONTS = [
  "Inter",
  "Press Start 2P",
  "VT323",
  "Silkscreen",
  "Orbitron",
  "Russo One",
  "Bungee",
  "Anton",
  "Bebas Neue",
  "Cinzel",
  "Permanent Marker",
  "Pacifico",
] as const;

const href =
  "https://fonts.googleapis.com/css2?" +
  [
    "Inter:wght@400;600;800;900",
    "Press+Start+2P",
    "VT323",
    "Silkscreen:wght@400;700",
    "Orbitron:wght@500;800",
    "Russo+One",
    "Bungee",
    "Anton",
    "Bebas+Neue",
    "Cinzel:wght@600;900",
    "Permanent+Marker",
    "Pacifico",
  ]
    .map((f) => "family=" + f)
    .join("&") +
  "&display=swap";

let started: Promise<void> | null = null;

/** Inject the Google Fonts stylesheet once and resolve when every family is usable on canvas. */
export function ensureFonts(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (started) return started;
  started = new Promise<void>((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = () => {
      Promise.all(FONTS.map((f) => document.fonts.load(`800 40px "${f}"`)))
        .catch(() => undefined)
        .then(() => resolve());
    };
    link.onerror = () => resolve(); // offline: fall back to system fonts
    document.head.appendChild(link);
  });
  return started;
}
