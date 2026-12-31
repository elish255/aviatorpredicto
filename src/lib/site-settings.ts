import { z } from "zod";

const optionalAudioUrl = z.string().trim().max(2048).refine((value) => {
  if (!value) return true;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}, "Weka kiungo cha HTTPS cha sauti.");
export const siteSettingsInput = z.object({
  whatsappChannel: z.string().trim().max(2048).refine((value) => {
    if (!value) return true;
    try { const url = new URL(value); return url.protocol === "https:" && url.hostname === "whatsapp.com" && /^\/channel\/[A-Za-z0-9]+\/?$/.test(url.pathname) && !url.search && !url.hash && !url.username && !url.password; } catch { return false; }
  }, "Weka link ya https://whatsapp.com/channel/..."),
  flightSoundEnabled: z.boolean(), crashSoundEnabled: z.boolean(),
  flightSoundUrl: optionalAudioUrl, crashSoundUrl: optionalAudioUrl,
});
export type SiteSettings = z.infer<typeof siteSettingsInput>;
export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  whatsappChannel: "", flightSoundEnabled: true, crashSoundEnabled: true, flightSoundUrl: "", crashSoundUrl: "",
};
export const pendingPaymentStatuses = ["pending", "processing"];
export function canConfirmPayment(status: string): boolean { return pendingPaymentStatuses.includes(status) || status === "cancelled"; }
