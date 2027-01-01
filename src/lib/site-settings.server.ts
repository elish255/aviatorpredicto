import { DEFAULT_SITE_SETTINGS, siteSettingsInput, type SiteSettings } from "./site-settings";
import { getAdminClient } from "./supabase.server";

export async function readSiteSettings(): Promise<SiteSettings> {
  const { data, error } = await getAdminClient().from("site_settings")
    .select("whatsapp_channel, flight_sound_enabled, crash_sound_enabled, flight_sound_url, crash_sound_url").eq("id", 1).single();
  if (error) throw new Error("Endesha SQL mpya ya Supabase ili mipangilio ipatikane.");
  const result = siteSettingsInput.safeParse({
    whatsappChannel: data?.whatsapp_channel, flightSoundEnabled: data?.flight_sound_enabled,
    crashSoundEnabled: data?.crash_sound_enabled, flightSoundUrl: data?.flight_sound_url, crashSoundUrl: data?.crash_sound_url,
  });
  return result.success ? result.data : DEFAULT_SITE_SETTINGS;
}
