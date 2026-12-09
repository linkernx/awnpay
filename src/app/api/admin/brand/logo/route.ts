import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { deleteLogo, MAX_LOGO_BYTES, saveLogo } from "@/lib/brand";

export const dynamic = "force-dynamic";

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser client; still requires the admin session cookie
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0].trim();
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function authorize(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return Response.json({ error: "Only the AwnPay admin can change the logo. Please log in again." }, { status: 403 });
  }
  if (!sameOrigin(request)) return Response.json({ error: "Cross-origin request blocked." }, { status: 403 });
  return null;
}

async function download(rawUrl: string): Promise<{ bytes: Buffer; name: string } | { error: string }> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { error: "That link isn't a valid URL." };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { error: "Only http(s) links are supported." };
  try {
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return { error: `Couldn't download the image (HTTP ${res.status}).` };
    const type = res.headers.get("content-type") ?? "";
    if (type && !type.startsWith("image/") && !type.startsWith("application/octet-stream")) {
      return { error: "That link doesn't point directly to an image file." };
    }
    const declared = Number(res.headers.get("content-length") ?? 0);
    if (declared > MAX_LOGO_BYTES) return { error: "The image is larger than 8 MB." };
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > MAX_LOGO_BYTES) return { error: "The image is larger than 8 MB." };
    const name = decodeURIComponent(url.pathname.split("/").pop() || "awnpay-logo");
    return { bytes, name };
  } catch {
    return { error: "Couldn't download the image from that link." };
  }
}

export async function POST(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Invalid upload." }, { status: 400 });
  }

  const file = form.get("file");
  const url = form.get("url");
  let bytes: Buffer;
  let name: string;

  if (file && typeof file !== "string" && file.size > 0) {
    if (file.size > MAX_LOGO_BYTES) return Response.json({ error: "The logo file is larger than 8 MB." }, { status: 413 });
    bytes = Buffer.from(await file.arrayBuffer());
    name = file.name || "awnpay-logo";
  } else if (typeof url === "string" && url.trim()) {
    const result = await download(url.trim());
    if ("error" in result) return Response.json({ error: result.error }, { status: 400 });
    bytes = result.bytes;
    name = result.name;
  } else {
    return Response.json({ error: "Choose the logo file to upload." }, { status: 400 });
  }

  try {
    const processed = await saveLogo(bytes, name);
    revalidatePath("/", "layout");
    return Response.json({ ok: true, width: processed.width, height: processed.height, mimeType: processed.mimeType });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Couldn't process that image." }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;
  await deleteLogo();
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}
