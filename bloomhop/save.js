// Turns the film into an MP4 on the phone itself: every frame is drawn once more at 1080 x 1920 and packed together with the music.
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, EncodedAudioPacketSource, Input, BufferSource, MP4, EncodedPacketSink, canEncodeVideo } from "./mp4.js";

const WIDE = 1080, TALL = 1920, RATE = 12e6;

export async function makeVideo({ view, size, draw, tune, seconds, fps = 30, onProgress = () => {}, signal }) {
  size(WIDE, TALL);
  const able = "VideoEncoder" in window && (await canEncodeVideo("avc", { width: WIDE, height: TALL, bitrate: RATE }).catch(() => false));
  return able ? pack({ view, draw, tune, seconds, fps, onProgress, signal }) : record({ view, draw, tune, seconds, fps, onProgress, signal });
}

async function pack({ view, draw, tune, seconds, fps, onProgress, signal }) {
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
  const film = new CanvasSource(view, { codec: "avc", bitrate: RATE, keyFrameInterval: 2 });
  output.addVideoTrack(film, { frameRate: fps });
  // The music is already packed the way MP4 wants it, so its packets are copied over as they are.
  let track = null, sound = null;
  if (tune) {
    try { track = await new Input({ source: new BufferSource(tune), formats: [MP4] }).getPrimaryAudioTrack(); sound = new EncodedAudioPacketSource(await track.codec); output.addAudioTrack(sound); } catch { track = null; }
  }
  await output.start();
  if (track) {
    const decoderConfig = await track.getDecoderConfig();
    let first = true;
    for await (const packet of new EncodedPacketSink(track).packets()) { if (packet.timestamp < 0) continue; await sound.add(packet, first ? { decoderConfig } : undefined); first = false; }
    sound.close();
  }
  const total = Math.round(seconds * fps);
  for (let n = 0; n < total; n++) {
    if (signal && signal.aborted) { await output.cancel(); throw new DOMException("stopped", "AbortError"); }
    draw(n / fps);
    await film.add(n / fps, 1 / fps);
    onProgress((n + 1) / total);
    if (n % 6 === 5) await new Promise((r) => setTimeout(r)); // let the page breathe
  }
  film.close();
  await output.finalize();
  return new Blob([output.target.buffer], { type: "video/mp4" });
}

// Older browsers: film the picture while it plays. Takes as long as the film itself.
async function record({ view, draw, tune, seconds, fps, onProgress, signal }) {
  const type = ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!type || !view.captureStream) throw new Error("no-video");
  const stream = view.captureStream(fps), parts = [];
  let ctx = null, play = null;
  if (tune) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const out = ctx.createMediaStreamDestination();
    play = ctx.createBufferSource(); play.buffer = await ctx.decodeAudioData(tune.slice(0)); play.connect(out);
    stream.addTrack(out.stream.getAudioTracks()[0]);
  }
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: RATE });
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const done = new Promise((r) => (rec.onstop = r));
  draw(0); rec.start(500); if (play) play.start();
  const t0 = performance.now();
  await new Promise((ok, no) => {
    const step = () => {
      const t = (performance.now() - t0) / 1000;
      if (signal && signal.aborted) return no(new DOMException("stopped", "AbortError"));
      draw(Math.min(t, seconds)); onProgress(Math.min(1, t / seconds));
      t < seconds ? requestAnimationFrame(step) : ok();
    };
    step();
  }).finally(() => { rec.stop(); if (ctx) ctx.close(); });
  await done;
  return new Blob(parts, { type: type.split(";")[0] });
}
