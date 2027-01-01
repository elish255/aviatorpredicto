import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ActionResult } from "./account.types";
import { siteSettingsInput } from "./site-settings";

export const getSiteSettings = createServerFn({ method: "GET" }).handler(async () => {
  const { readSiteSettings } = await import("./site-settings.server");
  return readSiteSettings();
});
export const updateSiteSettings = createServerFn({ method: "POST" })
  .inputValidator((input) => siteSettingsInput.extend({ accessToken: z.string().min(20) }).parse(input))
  .handler(async ({ data }): Promise<ActionResult> => {
    const { getAdminClient, requireAdmin } = await import("./supabase.server");
    await requireAdmin(data.accessToken);
    const { error } = await getAdminClient().from("site_settings").update({
      whatsapp_channel: data.whatsappChannel, flight_sound_enabled: data.flightSoundEnabled,
      crash_sound_enabled: data.crashSoundEnabled, flight_sound_url: data.flightSoundUrl,
      crash_sound_url: data.crashSoundUrl, updated_at: new Date().toISOString(),
    }).eq("id", 1).select("id").single();
    return error ? { ok: false, message: "Mipangilio haijahifadhiwa. Hakikisha SQL mpya imeendeshwa." } : { ok: true, message: "Mipangilio imehifadhiwa; users wataipokea moja kwa moja." };
  });
