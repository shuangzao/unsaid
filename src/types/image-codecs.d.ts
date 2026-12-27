declare module 'pngjs' {
  export class PNG {
    width: number
    height: number
    data: Buffer
    static sync: { read(buffer: Buffer | Uint8Array): PNG }
  }
}
declare module 'jpeg-js' {
  export function encode(
    image: { data: Uint8Array | Buffer; width: number; height: number },
    quality?: number,
  ): { data: Buffer; width: number; height: number }
}
