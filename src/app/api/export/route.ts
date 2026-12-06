import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { NextResponse } from "next/server";
import type { ExportFormat, ExportRequest, ExportResolution } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 600;
export const dynamic = "force-dynamic";

const SIZES: Record<ExportResolution, [number, number]> = { "1080p": [1920, 1080], "1440p": [2560, 1440], "4k": [3840, 2160] };
const MIME: Record<ExportFormat, string> = { mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime" };

/** Codec flags per output format. MOV = ProRes 4444 with alpha, WebM = VP8 with alpha, MP4 = H.264. */
const CODEC_ARGS: Record<ExportFormat, string[]> = {
  mp4: ["--codec=h264", "--crf=16", "--pixel-format=yuv420p"],
  webm: ["--codec=vp8", "--image-format=png", "--pixel-format=yuva420p"],
  mov: ["--codec=prores", "--prores-profile=4444", "--image-format=png", "--pixel-format=yuva444p10le"],
};

// Rendering is CPU/RAM heavy: one job at a time per server instance.
let busy = false;

export async function POST(req: Request) {
  let body: ExportRequest;
  try { body = (await req.json()) as ExportRequest; } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const { project, format, resolution, fps } = body;
  if (!project?.scenes?.length || !(format in MIME) || !(resolution in SIZES) || ![24, 30, 60].includes(fps))
    return NextResponse.json({ error: "Invalid export request" }, { status: 400 });
  const seconds = project.scenes.reduce((a, s) => a + s.duration, 0);
  if (seconds > 300) return NextResponse.json({ error: "Projects are limited to 5 minutes" }, { status: 400 });
  if (busy) return NextResponse.json({ error: "Another render is in progress, try again shortly" }, { status: 429 });

  busy = true;
  const dir = path.join(tmpdir(), `mendgg-${randomUUID()}`);
  try {
    await mkdir(dir, { recursive: true });
    const [width, height] = SIZES[resolution];
    const propsFile = path.join(dir, "props.json");
    const out = path.join(dir, `out.${format}`);
    await writeFile(propsFile, JSON.stringify({ project, width, height, fps }));

    const cli = path.join(process.cwd(), "node_modules", "@remotion", "cli", "remotion-cli.js");
    const args = [cli, "render", "remotion/index.ts", "Main", out, `--props=${propsFile}`, "--log=error", "--overwrite", ...CODEC_ARGS[format]];

    await new Promise<void>((resolve, reject) => {
      const p = spawn(process.execPath, args, { cwd: process.cwd(), stdio: ["ignore", "pipe", "pipe"] });
      let err = "";
      p.stderr.on("data", (d) => (err += d));
      p.stdout.on("data", (d) => (err += d));
      p.on("error", reject);
      p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(err.slice(-800) || `Remotion exited with ${code}`))));
    });

    const file = await readFile(out);
    return new Response(new Uint8Array(file), {
      headers: { "Content-Type": MIME[format], "Content-Length": String(file.length), "Content-Disposition": `attachment; filename="export.${format}"` },
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  } finally {
    busy = false;
    rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}
