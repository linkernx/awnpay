import { promises as fs } from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "tmp-logo", ".turbo", "coverage"]);
const skipFile = (name: string) => name.startsWith(".env") || name.endsWith(".zip") || name.endsWith(".tsbuildinfo") || name === ".DS_Store";

async function addDirectory(zip: JSZip, root: string, relative = ""): Promise<void> {
  const entries = await fs.readdir(path.join(root, relative), { withFileTypes: true });
  for (const entry of entries) {
    const rel = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) await addDirectory(zip, root, rel);
    } else if (entry.isFile() && !skipFile(entry.name)) {
      zip.file(`awnpay/${rel}`, await fs.readFile(path.join(root, rel)));
    }
  }
}

/** Admin-only: the complete project source as a ZIP (no .env secrets, no node_modules / build output). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return new Response("Forbidden", { status: 403 });

  const zip = new JSZip();
  await addDirectory(zip, process.cwd());
  zip.file(
    "awnpay/.env.example",
    [
      "DATABASE_URL=postgresql://user:password@host:5432/awnpay",
      "# Optional",
      "ADMIN_PASSWORD=",
      "GOOGLE_CLIENT_ID=",
      "GOOGLE_CLIENT_SECRET=",
      "RESEND_API_KEY=",
      "SMTP_HOST=",
      "SMTP_PORT=587",
      "SMTP_USER=",
      "SMTP_PASS=",
      "EMAIL_FROM=",
      "",
    ].join("\n"),
  );
  const data = await zip.generateAsync({ type: "arraybuffer", compression: "DEFLATE", compressionOptions: { level: 6 } });
  return new Response(data, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="awnpay-source.zip"',
      "Cache-Control": "no-store",
    },
  });
}
