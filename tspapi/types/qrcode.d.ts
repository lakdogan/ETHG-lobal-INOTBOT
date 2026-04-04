declare module "qrcode" {
  export interface QRCodeRenderOptions {
    color?: {
      dark?: string;
      light?: string;
    };
    margin?: number;
    scale?: number;
    width?: number;
  }

  export function toCanvas(
    canvas: HTMLCanvasElement,
    text: string,
    options?: QRCodeRenderOptions,
  ): Promise<void>;

  export function toDataURL(
    text: string,
    options?: QRCodeRenderOptions,
  ): Promise<string>;

  const QRCode: {
    toCanvas: typeof toCanvas;
    toDataURL: typeof toDataURL;
  };

  export default QRCode;
}
