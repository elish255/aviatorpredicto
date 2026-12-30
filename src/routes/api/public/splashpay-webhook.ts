import { createFileRoute } from "@tanstack/react-router";
import { getAdminClient } from "@/lib/supabase.server";

function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function signatureMatches(rawBody: string, timestamp: string, signature: string, secret: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const expected = hex(await crypto.subtle.sign("HMAC", key, encoder.encode(`${timestamp}.${rawBody}`)));
  if (expected.length !== signature.length) return false;
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ signature.charCodeAt(index);
  }
  return difference === 0;
}

function readWebhook(payload: unknown) {
  if (!payload || typeof payload !== "object" || !("data" in payload)) return null;
  const data = payload.data;
  if (!data || typeof data !== "object" || !("reference" in data) || !("status" in data)) return null;
  const providerReference = "provider_reference" in data && typeof data.provider_reference === "string" && data.provider_reference ? data.provider_reference : null;
  return {
    reference: String(data.reference),
    status: String(data.status),
    providerReference,
    payload,
  };
}

export const Route = createFileRoute("/api/public/splashpay-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawBody = await request.text();
        const timestamp = request.headers.get("x-splashpay-timestamp");
        const signature = request.headers.get("x-splashpay-signature");
        const secret = process.env["SPLASHPAY_WEBHOOK_SECRET"];
        if (!secret || !timestamp || !signature) return Response.json({ error: "Unauthorized" }, { status: 401 });
        if (!(await signatureMatches(rawBody, timestamp, signature, secret))) {
          return Response.json({ error: "Invalid signature" }, { status: 401 });
        }
        let parsed: unknown;
        try {
          parsed = JSON.parse(rawBody);
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }
        const webhook = readWebhook(parsed);
        if (!webhook) return Response.json({ error: "Invalid payload" }, { status: 400 });
        const status = webhook.status === "in_progress" ? "processing" : webhook.status;
        const { error } = await getAdminClient().rpc("process_splashpay_payment", {
          _reference: webhook.reference,
          _status: status,
          _provider_reference: webhook.providerReference,
          _payload: webhook.payload,
        });
        if (error) return Response.json({ error: "Processing failed" }, { status: 500 });
        return Response.json({ success: true });
      },
    },
  },
});
