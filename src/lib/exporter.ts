import type Konva from "konva";
import { useStudio } from "./store";

export const RESOLUTIONS = { "1080p": [1920, 1080], "1440p": [2560, 1440], "4k": [3840, 2160] } as const;

/**
 * Draft export: records the live editor canvas in real time with MediaRecorder (WebM).
 * Resolution = on-screen preview resolution, and alpha is not preserved.
 * Use the server (Remotion + FFmpeg) export for final 1080p/4K/60fps/transparent output.
 */
export async function recordDraftWebM(stage: Konva.Stage, onProgress: (p: number) => void): Promise<Blob> {
  const canvas = stage.content.querySelector("canvas") as HTMLCanvasElement | null;
  if (!canvas || !canvas.captureStream) throw new Error("This browser cannot record the canvas.");
  const st = useStudio.getState();
  const dur = st.project.scenes[st.sceneIndex].duration;
  const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m));
  if (!mime) throw new Error("WebM recording is not supported in this browser.");
  const rec = new MediaRecorder(canvas.captureStream(60), { mimeType: mime, videoBitsPerSecond: 12_000_000 });
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<Blob>((res) => (rec.onstop = () => res(new Blob(chunks, { type: "video/webm" }))));

  st.select(null);
  st.setTime(0);
  rec.start();
  st.setPlaying(true);
  await new Promise<void>((resolve) => {
    const iv = setInterval(() => {
      const s = useStudio.getState();
      onProgress(Math.min(1, s.time / dur));
      if (!s.playing) { clearInterval(iv); resolve(); }
    }, 100);
  });
  await new Promise((r) => setTimeout(r, 150));
  rec.stop();
  return done;
}

export async function requestServerExport(body: unknown, signal?: AbortSignal): Promise<Blob> {
  const res = await fetch("/api/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  if (!res.ok) throw new Error((await res.json().catch(() => ({ error: res.statusText }))).error ?? "Export failed");
  return res.blob();
}

export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
