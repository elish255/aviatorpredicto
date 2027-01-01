// Only public display settings are requested; no session or private data is sent.
window.aviatorSiteSettings = { whatsappChannel: "", flightSoundEnabled: true, crashSoundEnabled: true, flightSoundUrl: "", crashSoundUrl: "" };
async function refreshAviatorSettings() {
  try {
    const response = await fetch("/api/public/site-settings", { cache: "no-store", credentials: "omit" });
    if (!response.ok) return;
    const settings = await response.json();
    if (typeof settings.whatsappChannel !== "string" || typeof settings.flightSoundEnabled !== "boolean" || typeof settings.crashSoundEnabled !== "boolean") return;
    const previous = window.aviatorSiteSettings;
    window.aviatorSiteSettings = settings;
    window.dispatchEvent(new CustomEvent("aviator-settings", { detail: { previous, settings } }));
  } catch { /* Keep the last known settings if connectivity is lost. */ }
}
refreshAviatorSettings().catch(() => {});
setInterval(() => { if (!document.hidden) refreshAviatorSettings().catch(() => {}); }, 15000);
