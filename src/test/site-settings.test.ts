import { describe, expect, it } from "vitest";
import { canConfirmPayment, DEFAULT_SITE_SETTINGS, siteSettingsInput } from "@/lib/site-settings";

describe("Admin display settings", () => {
  it("accepts only WhatsApp Channel links or an empty value", () => {
    expect(siteSettingsInput.safeParse({ ...DEFAULT_SITE_SETTINGS, whatsappChannel: "https://whatsapp.com/channel/ABC123" }).success).toBe(true);
    expect(siteSettingsInput.safeParse({ ...DEFAULT_SITE_SETTINGS, whatsappChannel: "https://evil.test/channel/ABC123" }).success).toBe(false);
    expect(siteSettingsInput.safeParse({ ...DEFAULT_SITE_SETTINGS, whatsappChannel: "javascript:alert(1)" }).success).toBe(false);
    expect(siteSettingsInput.safeParse(DEFAULT_SITE_SETTINGS).success).toBe(true);
  });
  it("allows sound toggles and HTTPS audio but rejects insecure audio URLs", () => {
    expect(siteSettingsInput.parse({ ...DEFAULT_SITE_SETTINGS, flightSoundEnabled: false }).flightSoundEnabled).toBe(false);
    expect(siteSettingsInput.safeParse({ ...DEFAULT_SITE_SETTINGS, crashSoundUrl: "http://example.com/audio.mp3" }).success).toBe(false);
    expect(siteSettingsInput.safeParse({ ...DEFAULT_SITE_SETTINGS, crashSoundUrl: "https://example.com/audio.mp3" }).success).toBe(true);
  });
  it("offers audited Paid on pending, processing and cancelled payments", () => {
    expect(canConfirmPayment("pending")).toBe(true);
    expect(canConfirmPayment("processing")).toBe(true);
    expect(canConfirmPayment("cancelled")).toBe(true);
    expect(canConfirmPayment("success")).toBe(false);
    expect(canConfirmPayment("failed")).toBe(false);
  });
});
