import QRCode from "qrcode";

export interface RenderQrCodeOptions {
  dark?: string;
  light?: string;
  margin?: number;
  scale?: number;
  width?: number;
}

const DEFAULT_QR_OPTIONS: RenderQrCodeOptions = {
  dark: "#ffffff",
  light: "#0e1528",
  margin: 1,
  scale: 6,
  width: 240,
};

export async function renderQrCodeToCanvas(
  canvas: HTMLCanvasElement,
  value: string,
  options?: RenderQrCodeOptions,
) {
  const finalOptions = {
    ...DEFAULT_QR_OPTIONS,
    ...(options ?? {}),
    color: {
      dark: options?.dark ?? DEFAULT_QR_OPTIONS.dark,
      light: options?.light ?? DEFAULT_QR_OPTIONS.light,
    },
  };

  await QRCode.toCanvas(canvas, value, finalOptions);
}

export async function createQrCodeDataUrl(
  value: string,
  options?: RenderQrCodeOptions,
) {
  const finalOptions = {
    ...DEFAULT_QR_OPTIONS,
    ...(options ?? {}),
    color: {
      dark: options?.dark ?? DEFAULT_QR_OPTIONS.dark,
      light: options?.light ?? DEFAULT_QR_OPTIONS.light,
    },
  };

  return QRCode.toDataURL(value, finalOptions);
}
