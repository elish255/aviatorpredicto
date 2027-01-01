import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { MAX_AUDIO_BYTES } from "./audio-upload";

export const uploadAdminAudio = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({
    accessToken: z.string().min(20), kind: z.enum(["flight", "crash"]),
    base64: z.string().max(4 * Math.ceil(MAX_AUDIO_BYTES / 3)),
  }).parse(input))
  .handler(async ({ data }) => {
    const { storeAdminAudio } = await import("./audio-upload.server");
    return storeAdminAudio(data);
  });
