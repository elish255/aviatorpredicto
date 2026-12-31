import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { upload, saveSettings, saveFee } = vi.hoisted(() => ({ upload: vi.fn(), saveSettings: vi.fn(), saveFee: vi.fn() }));
vi.mock("@/lib/site-settings.functions", () => ({ updateSiteSettings: saveSettings }));
vi.mock("@/lib/admin.functions", () => ({ updateVerificationFee: saveFee }));
vi.mock("@/lib/audio-upload.functions", () => ({ uploadAdminAudio: upload }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
import { AdminSettings } from "@/components/admin/AdminSettings";
import { DEFAULT_SITE_SETTINGS } from "@/lib/site-settings";
import { AudioUpload } from "@/components/admin/AudioUpload";
import { MAX_AUDIO_BYTES } from "@/lib/audio-upload";
beforeEach(() => { vi.resetAllMocks(); }); afterEach(cleanup);
function setup(url = "") {
  const onChange = vi.fn(); const onBusyChange = vi.fn();
  render(<AudioUpload accessToken="test-token-placeholder" kind="flight" url={url} onChange={onChange} onBusyChange={onBusyChange} disabled={false} />);
  return { onChange, onBusyChange, input: screen.getByLabelText("Import sauti ya kupaa") };
}
describe("Sound file picker", () => {
  it("uploads a chosen file and passes its resulting URL to settings without a URL input", async () => {
    upload.mockResolvedValue({ ok: true, url: "https://example.com/audio.wav", message: "Sauti imepakiwa" });
    const { input, onChange, onBusyChange } = setup();
    expect(input).toHaveAttribute("type", "file");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    fireEvent.change(input, { target: { files: [new File(["RIFFtestWAVEdata"], "sound.wav", { type: "audio/wav" })] } });
    await waitFor(() => expect(onChange).toHaveBeenCalledWith("https://example.com/audio.wav"));
    expect(upload).toHaveBeenCalledWith({ data: expect.objectContaining({ kind: "flight", accessToken: "test-token-placeholder", base64: expect.any(String) }) });
    expect(onBusyChange).toHaveBeenCalledWith(true); expect(onBusyChange).toHaveBeenLastCalledWith(false);
  });
  it("rejects oversized files locally and keeps the old sound", () => {
    const { input, onChange } = setup("https://example.com/old.mp3");
    fireEvent.change(input, { target: { files: [new File([new Uint8Array(MAX_AUDIO_BYTES + 1)], "large.wav")] } });
    expect(upload).not.toHaveBeenCalled(); expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText(/Chagua faili lisilo tupu/)).toBeInTheDocument();
  });
  it("keeps the old choice when upload fails and can restore built-in audio explicitly", async () => {
    upload.mockResolvedValue({ ok: false, message: "Imeshindikana" });
    const { input, onChange } = setup("https://example.com/old.mp3");
    fireEvent.change(input, { target: { files: [new File(["test"], "test.mp3")] } });
    await screen.findByText("Imeshindikana"); expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Rudisha sauti ya awali" }));
    expect(onChange).toHaveBeenCalledWith("");
  });
});


describe("Admin sound settings save", () => {
  it("disables save while uploading and saves the uploaded URL with the settings", async () => {
    let finish: ((value: { ok: boolean; url: string; message: string }) => void) | undefined;
    upload.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    saveSettings.mockResolvedValue({ ok: true, message: "Mipangilio imehifadhiwa" });
    render(<QueryClientProvider client={new QueryClient()}><AdminSettings accessToken="test-token-placeholder" settings={DEFAULT_SITE_SETTINGS} verificationFee={0} /></QueryClientProvider>);
    const save = screen.getByRole("button", { name: "Hifadhi WhatsApp na sauti" });
    fireEvent.change(screen.getByLabelText("Import sauti ya kupaa"), { target: { files: [new File(["RIFFtestWAVE"], "sound.wav")] } });
    await screen.findByText("Inapakia sauti...");
    expect(save).toBeDisabled(); expect(saveSettings).not.toHaveBeenCalled();
    await waitFor(() => expect(upload).toHaveBeenCalled());
    if (!finish) throw new Error("Upload pending promise missing");
    finish({ ok: true, url: "https://example.com/imported.wav", message: "Sauti imepakiwa" });
    await waitFor(() => expect(save).toBeEnabled());
    fireEvent.click(save);
    await waitFor(() => expect(saveSettings.mock.calls[0]?.[0]).toEqual({ data: { accessToken: "test-token-placeholder", ...DEFAULT_SITE_SETTINGS, flightSoundUrl: "https://example.com/imported.wav" } }));
  });
});
