import "server-only";
import { MAX_UPLOAD_BYTES } from "@/lib/segmentation";

const AI_SERVICE_URL = process.env.AI_SERVICE_URL ?? "http://127.0.0.1:8000";
const AI_SERVICE_TOKEN = process.env.AI_SERVICE_TOKEN ?? "";

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** The browser's only way to reach the AI service. Nothing is written to disk. */
export async function POST(request: Request) {
  // Refuse obviously oversized requests before reading them into memory.
  if (Number(request.headers.get("content-length")) > MAX_UPLOAD_BYTES + 10_000) {
    return fail(413, "That photo is too large.");
  }

  let image: FormDataEntryValue | null;
  try {
    image = (await request.formData()).get("image");
  } catch {
    return fail(400, "No photo was received.");
  }
  if (!(image instanceof File)) return fail(400, "No photo was received.");
  if (image.size > MAX_UPLOAD_BYTES) return fail(413, "That photo is too large.");

  const body = new FormData();
  body.append("image", image, "hand.jpg");

  let response: Response;
  try {
    response = await fetch(`${AI_SERVICE_URL}/api/v1/segment-nails`, {
      method: "POST",
      body,
      headers: AI_SERVICE_TOKEN ? { "X-Internal-Token": AI_SERVICE_TOKEN } : {},
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    console.error("AI service unreachable:", error);
    return fail(502, "The nail finder isn't running. Start the AI service, then try again.");
  }

  if (response.ok) return Response.json(await response.json());

  const detail = (await response.json().catch(() => null))?.detail;
  // These messages are written for users. Anything else stays in the server log.
  if ([413, 422, 503].includes(response.status) && typeof detail === "string") {
    return fail(response.status, detail);
  }
  console.error("AI service error:", response.status, detail);
  return fail(502, "Something went wrong while finding your nails. Try again.");
}
