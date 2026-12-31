import { AUDIO_BUCKET, detectAudio, MAX_AUDIO_BYTES } from "./audio-upload";
import { getAdminClient, requireAdmin } from "./supabase.server";

export async function storeAdminAudio(data: { accessToken: string; kind: "flight" | "crash"; base64: string }): Promise<{ ok: boolean; message: string; url?: string }> {
  await requireAdmin(data.accessToken);
  if (!data.base64 || data.base64.length > 4 * Math.ceil(MAX_AUDIO_BYTES / 3) || (data.base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data.base64))) {
    return { ok: false, message: "Faili si sahihi au imezidi MB 2." };
  }
  const bytes = Buffer.from(data.base64, "base64");
  const audio = detectAudio(bytes);
  if (!audio || !bytes.length || bytes.length > MAX_AUDIO_BYTES) return { ok: false, message: "Chagua sauti ya MP3, WAV au OGG isiyozidi MB 2." };
  const bucket = getAdminClient().storage.from(AUDIO_BUCKET);
  const path = `${data.kind}/${crypto.randomUUID()}.${audio.extension}`;
  const { error } = await bucket.upload(path, bytes, { contentType: audio.contentType, upsert: false, cacheControl: "31536000" });
  if (error) return { ok: false, message: "Sauti haijapakiwa. Hakikisha SQL ya audio-storage imeendeshwa na jaribu tena." };
  const { data: publicFile } = bucket.getPublicUrl(path);
  return { ok: true, url: publicFile.publicUrl, message: "Sauti imepakiwa. Bonyeza Hifadhi WhatsApp na sauti ili kuitumia." };
}
