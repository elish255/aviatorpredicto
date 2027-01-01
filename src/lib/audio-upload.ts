export const MAX_AUDIO_BYTES = 2 * 1024 * 1024;
export const AUDIO_BUCKET = "aviator-sounds";
export const AUDIO_ACCEPT = ".mp3,.wav,.ogg,audio/mpeg,audio/wav,audio/x-wav,audio/ogg";

// Do not trust a file extension or browser MIME type for public uploads.
export function detectAudio(bytes: Uint8Array): { extension: string; contentType: string } | null {
  const tag = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if (bytes.length < 12) return null;
  if (tag(0, 4) === "RIFF" && tag(8, 12) === "WAVE") return { extension: "wav", contentType: "audio/wav" };
  if (tag(0, 4) === "OggS" && (tag(28, 35) === "\u0001vorbis" || tag(28, 36) === "OpusHead")) return { extension: "ogg", contentType: "audio/ogg" };
  if (tag(0, 3) === "ID3" || (bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0 && ((bytes[1] ?? 0) & 6) !== 0)) return { extension: "mp3", contentType: "audio/mpeg" };
  return null;
}
