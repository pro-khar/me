// Cloudflare Pages Function: POST /api/resume
// Verifies a Turnstile token server-side, then streams the resume PDF from a private R2 bucket.
//
// Required Pages project settings:
//   - Secret  TURNSTILE_SECRET_KEY  (from the Turnstile widget in the Cloudflare dashboard)
//   - R2 binding  RESUME_BUCKET     (bucket holding the PDF)
//   - Optional var RESUME_OBJECT_KEY (defaults to "resume.pdf")

interface R2ObjectBody {
  body: ReadableStream;
}

interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
}

interface Env {
  TURNSTILE_SECRET_KEY: string;
  RESUME_BUCKET: R2Bucket;
  RESUME_OBJECT_KEY?: string;
}

interface SiteverifyResult {
  success: boolean;
  action?: string;
  "error-codes"?: string[];
}

const TURNSTILE_ACTION = "resume-download";

const text = (body: string, status: number) =>
  new Response(body, {
    status,
    headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
  });

export const onRequestPost = async ({
  request,
  env,
}: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  let token: unknown;
  try {
    ({ token } = (await request.json()) as { token?: unknown });
  } catch {
    return text("Invalid request body", 400);
  }
  if (typeof token !== "string" || token.length === 0 || token.length > 2048) {
    return text("Missing verification token", 400);
  }

  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET_KEY);
  form.append("response", token);
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) form.append("remoteip", ip);

  const verify = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", body: form }
  );
  const outcome = (await verify.json()) as SiteverifyResult;

  // Test keys don't echo an action, so only enforce it when one comes back.
  if (!outcome.success || (outcome.action && outcome.action !== TURNSTILE_ACTION)) {
    return text("Verification failed", 403);
  }

  const object = await env.RESUME_BUCKET.get(
    env.RESUME_OBJECT_KEY ?? "resume.pdf"
  );
  if (!object) return text("Resume not found", 404);

  return new Response(object.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="Prakhar-Verma-Resume.pdf"',
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
};
