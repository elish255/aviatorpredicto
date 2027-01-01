import { beforeEach, describe, expect, it, vi } from "vitest";
import { Buffer } from "node:buffer";
import { AUDIO_BUCKET, detectAudio, MAX_AUDIO_BYTES } from "@/lib/audio-upload";

const { requireAdmin, storage, upload, getPublicUrl } = vi.hoisted(() => ({ requireAdmin: vi.fn(), storage: vi.fn(), upload: vi.fn(), getPublicUrl: vi.fn() }));
vi.mock("@/lib/supabase.server", () => ({ requireAdmin, getAdminClient: () => ({ storage: { from: storage } }) }));
import { storeAdminAudio } from "@/lib/audio-upload.server";

function wav(size = 44): Buffer {
  const file = Buffer.alloc(size); file.write("RIFF", 0); file.write("WAVE", 8); return file;
}
beforeEach(() => {
  vi.resetAllMocks(); requireAdmin.mockResolvedValue({ id: "admin" });
  storage.mockReturnValue({ upload, getPublicUrl }); upload.mockResolvedValue({ error: null });
  getPublicUrl.mockImplementation((path: string) => ({ data: { publicUrl: `https://example.supabase.co/storage/v1/object/public/${AUDIO_BUCKET}/${path}` } }));
});
function save(base64 = wav().toString("base64")) { return storeAdminAudio({ accessToken: "test-token-placeholder", kind: "flight", base64 }); }

describe("Admin audio uploads", () => {
  it("requires admin before accessing any storage", async () => {
    requireAdmin.mockRejectedValue(new Error("Admin required"));
    await expect(save()).rejects.toThrow("Admin required");
    expect(storage).not.toHaveBeenCalled();
  });
  it("uses a unique typed public object, no filename from the browser", async () => {
    const first = await save(); const second = await save();
    expect(storage).toHaveBeenCalledWith(AUDIO_BUCKET);
    expect(upload).toHaveBeenCalledWith(expect.stringMatching(/^flight\/[a-f0-9-]+\.wav$/), expect.any(Buffer), expect.objectContaining({ contentType: "audio/wav", upsert: false }));
    expect(first.ok).toBe(true); expect(first.url).toMatch(/^https:\/\//);
    expect(first.url).not.toBe(second.url);
  });
  it("rejects empty, invalid, nonaudio and oversized payloads without writing", async () => {
    for (const input of ["", "!@#$", "abc", Buffer.from("<script>alert(1)</script>").toString("base64"), wav(MAX_AUDIO_BYTES + 1).toString("base64")]) {
      expect((await save(input)).ok).toBe(false);
    }
    expect(upload).not.toHaveBeenCalled();
  });
  it("accepts the size boundary without a regex stack overflow", async () => {
    expect((await save(wav(MAX_AUDIO_BYTES).toString("base64"))).ok).toBe(true);
  });
  it("does not return a URL when bucket upload fails", async () => {
    upload.mockResolvedValue({ error: new Error("Missing bucket") });
    const result = await save(); expect(result.ok).toBe(false); expect(result.url).toBeUndefined();
    expect(result.message).toContain("audio-storage");
  });
  it("recognizes supported audio headers, not executable or video-only files", () => {
    expect(detectAudio(wav())?.contentType).toBe("audio/wav");
    const mp3 = Buffer.alloc(20); mp3.write("ID3"); expect(detectAudio(mp3)?.extension).toBe("mp3");
    const ogg = Buffer.alloc(40); ogg.write("OggS"); ogg.write("OpusHead", 28); expect(detectAudio(ogg)?.extension).toBe("ogg");
    expect(detectAudio(Buffer.from("<!doctype html>"))).toBeNull();
  });
});
