import type { DotType, Options } from "qr-code-styling";

export type QrInputType = "url" | "text";
export type QrErrorCorrectionLevel = "L" | "M" | "Q" | "H";
export type QrDotStyle = "square" | "dots" | "rounded";
export type QrExportScale = 1 | 2 | 4;

export interface QrStyleOptions {
  size: number;
  foreground: string;
  background: string;
  errorCorrectionLevel: QrErrorCorrectionLevel;
  logoDataUrl: string | null;
  logoSize: number;
  dotStyle: QrDotStyle;
  margin: number;
  transparentBackground: boolean;
  exportScale: QrExportScale;
}

export const DEFAULT_QR_OPTIONS: QrStyleOptions = {
  size: 300,
  foreground: "#1e293b",
  background: "#ffffff",
  errorCorrectionLevel: "M",
  logoDataUrl: null,
  logoSize: 0.3,
  dotStyle: "rounded",
  margin: 10,
  transparentBackground: false,
  exportScale: 1,
};

export const LIGHT_QR_PRESET = {
  foreground: "#1e293b",
  background: "#ffffff",
} as const;

export const DARK_QR_PRESET = {
  foreground: "#f8fafc",
  background: "#0f172a",
} as const;

export const EXAMPLE_URL = "https://example.com";
export const EXAMPLE_TEXT = "안녕하세요! QR Code 제작 앱입니다.";

export const STORAGE_KEY = "qr-generator-state";
export const LONG_TEXT_THRESHOLD = 500;

export const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024;
export const ACCEPTED_LOGO_TYPES = ["image/png", "image/jpeg", "image/jpg"];

const HEX_REGEX = /^#?([0-9A-Fa-f]{6})$/;
const DOT_STYLES: QrDotStyle[] = ["square", "dots", "rounded"];

export interface QrGeneratorPersistedState {
  inputType: QrInputType;
  urlValue: string;
  textValue: string;
  options: QrStyleOptions;
}

export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function getQrPayload(type: QrInputType, rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";
  if (type === "url") return normalizeUrl(trimmed);
  return trimmed;
}

export function validateUrlPayload(payload: string): {
  valid: boolean;
  message?: string;
} {
  if (!payload.trim()) return { valid: true };

  try {
    const url = new URL(payload);
    if (!["http:", "https:"].includes(url.protocol)) {
      return {
        valid: false,
        message: "http 또는 https URL만 지원합니다.",
      };
    }
    if (!url.hostname.includes(".")) {
      return {
        valid: false,
        message: "도메인 형식이 올바르지 않을 수 있습니다.",
      };
    }
    return { valid: true };
  } catch {
    return { valid: false, message: "올바른 URL 형식이 아닙니다." };
  }
}

export function isLongPayload(payload: string): boolean {
  return payload.length >= LONG_TEXT_THRESHOLD;
}

export function normalizeHexColor(value: string): string | null {
  const match = value.trim().match(HEX_REGEX);
  if (!match) return null;
  return `#${match[1].toLowerCase()}`;
}

export function getDownloadFilename(payload: string, exportScale?: QrExportScale): string {
  let base: string;

  if (payload.startsWith("http://") || payload.startsWith("https://")) {
    try {
      const url = new URL(payload);
      const host = url.hostname
        .replace(/[^a-z0-9-]/gi, "-")
        .replace(/-+/g, "-")
        .slice(0, 40);
      base = host ? `qr-${host}` : "qrcode";
    } catch {
      base = "qrcode";
    }
  } else {
    const slug = payload
      .slice(0, 30)
      .replace(/[^a-z0-9가-힣]/gi, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase();
    base = slug ? `qr-${slug}` : "qrcode";
  }

  if (exportScale && exportScale > 1) {
    return `${base}@${exportScale}x`;
  }
  return base;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseDotStyle(value: unknown): QrDotStyle {
  if (typeof value === "string" && DOT_STYLES.includes(value as QrDotStyle)) {
    return value as QrDotStyle;
  }
  return DEFAULT_QR_OPTIONS.dotStyle;
}

function parseExportScale(value: unknown): QrExportScale {
  if (value === 2 || value === 4) return value;
  return 1;
}

export function normalizeStyleOptions(
  partial?: Partial<QrStyleOptions>
): QrStyleOptions {
  return {
    ...DEFAULT_QR_OPTIONS,
    ...partial,
    logoDataUrl:
      typeof partial?.logoDataUrl === "string" ? partial.logoDataUrl : null,
    logoSize: clamp(
      typeof partial?.logoSize === "number" ? partial.logoSize : 0.3,
      0.15,
      0.45
    ),
    dotStyle: parseDotStyle(partial?.dotStyle),
    margin: clamp(
      typeof partial?.margin === "number" ? partial.margin : 10,
      0,
      48
    ),
    transparentBackground: Boolean(partial?.transparentBackground),
    exportScale: parseExportScale(partial?.exportScale),
  };
}

export function buildQrConfig(
  data: string,
  options: QrStyleOptions,
  renderScale = 1
): Options {
  const pixelSize = Math.round(options.size * renderScale);
  const backgroundColor = options.transparentBackground
    ? "transparent"
    : options.background;

  const config: Options = {
    width: pixelSize,
    height: pixelSize,
    type: "canvas",
    data,
    margin: options.margin,
    qrOptions: {
      typeNumber: 0,
      mode: "Byte",
      errorCorrectionLevel: options.errorCorrectionLevel,
    },
    imageOptions: {
      hideBackgroundDots: true,
      imageSize: options.logoSize,
      margin: 8,
      crossOrigin: "anonymous",
    },
    dotsOptions: {
      color: options.foreground,
      type: options.dotStyle as DotType,
    },
    backgroundOptions: {
      color: backgroundColor,
    },
  };

  config.image = options.logoDataUrl ?? undefined;

  return config;
}

export async function loadQrCodeStyling() {
  const qrModule = await import("qr-code-styling");
  return qrModule.default;
}

export async function downloadQrAtScale(
  payload: string,
  options: QrStyleOptions,
  extension: "png" | "svg"
): Promise<void> {
  const QRCodeStyling = await loadQrCodeStyling();
  const scale = options.exportScale;
  const config = buildQrConfig(payload, options, scale);
  const exportQr = new QRCodeStyling(config);
  const name = getDownloadFilename(payload, scale > 1 ? scale : undefined);

  await exportQr.download({ name, extension });
}

export function readLogoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ACCEPTED_LOGO_TYPES.includes(file.type)) {
      reject(new Error("PNG 또는 JPG 이미지만 업로드할 수 있습니다."));
      return;
    }
    if (file.size > MAX_LOGO_SIZE_BYTES) {
      reject(new Error("로고 파일은 2MB 이하여야 합니다."));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("이미지를 읽을 수 없습니다."));
      }
    };
    reader.onerror = () => reject(new Error("이미지를 읽을 수 없습니다."));
    reader.readAsDataURL(file);
  });
}

export function loadPersistedState(): QrGeneratorPersistedState | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as QrGeneratorPersistedState;
    if (!parsed || typeof parsed !== "object") return null;

    return {
      inputType: parsed.inputType === "text" ? "text" : "url",
      urlValue: typeof parsed.urlValue === "string" ? parsed.urlValue : "",
      textValue: typeof parsed.textValue === "string" ? parsed.textValue : "",
      options: normalizeStyleOptions(parsed.options),
    };
  } catch {
    return null;
  }
}

/** 로고 base64가 이 길이를 넘으면 localStorage에 포함하지 않습니다. */
export const MAX_PERSISTED_LOGO_DATA_URL_LENGTH = 120_000;

export type PersistSaveResult = "ok" | "partial" | "failed";

export function savePersistedState(
  state: QrGeneratorPersistedState
): PersistSaveResult {
  if (typeof window === "undefined") return "ok";

  const logo = state.options.logoDataUrl;
  const logoTooLarge =
    typeof logo === "string" && logo.length > MAX_PERSISTED_LOGO_DATA_URL_LENGTH;

  const stateWithoutLogo: QrGeneratorPersistedState = {
    ...state,
    options: { ...state.options, logoDataUrl: null },
  };

  const trySave = (payload: QrGeneratorPersistedState) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  };

  if (logoTooLarge) {
    try {
      trySave(stateWithoutLogo);
      return "partial";
    } catch {
      return "failed";
    }
  }

  try {
    trySave(state);
    return "ok";
  } catch {
    if (!logo) return "failed";
    try {
      trySave(stateWithoutLogo);
      return "partial";
    } catch {
      return "failed";
    }
  }
}
