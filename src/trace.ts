import type { ReportV1 } from "./report";

const browserPatterns = [
  ["Edge", /\b(?:EdgiOS|EdgA|Edg|Edge)\/([\d.]+)/],
  ["Opera", /\b(?:OPR|Opera)\/([\d.]+)/],
  ["Firefox", /\b(?:FxiOS|Firefox)\/([\d.]+)/],
  ["Chrome", /\b(?:CriOS|HeadlessChrome|Chrome)\/([\d.]+)/],
  ["Chromium", /\bChromium\/([\d.]+)/],
  ["Safari", /\bVersion\/([\d.]+).*\bSafari\//],
] as const;

export function readEnvironment(source: Window): ReportV1["environment"] {
  let browserFamily = "unknown";
  let browserVersion = "unknown";
  for (const [family, pattern] of browserPatterns) {
    const version = source.navigator.userAgent.match(pattern)?.[1];
    if (version) {
      browserFamily = family;
      browserVersion = version;
      break;
    }
  }

  return {
    browserFamily,
    browserVersion,
    screenWidth: source.screen.width,
    screenHeight: source.screen.height,
    viewportWidth: source.innerWidth,
    viewportHeight: source.innerHeight,
  };
}
