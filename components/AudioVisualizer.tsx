"use client";

import { useEffect, useRef } from "react";
import { usePipecatClientMediaTrack } from "@pipecat-ai/client-react";

const BAR_COUNT = 28;

/**
 * Live level meter built from the real local-mic and bot audio tracks
 * (via usePipecatClientMediaTrack), so it animates exactly when either
 * side is speaking — no fake CSS animation, no extra getUserMedia call.
 */
export default function AudioVisualizer() {
  const localTrack = usePipecatClientMediaTrack("audio", "local");
  const botTrack = usePipecatClientMediaTrack("audio", "bot");
  const barsRef = useRef<Array<HTMLDivElement | null>>([]);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!localTrack && !botTrack) return;

    const ctx = new AudioContext();
    const analysers: AnalyserNode[] = [];
    const sources: MediaStreamAudioSourceNode[] = [];

    for (const track of [localTrack, botTrack]) {
      if (!track) continue;
      const source = ctx.createMediaStreamSource(new MediaStream([track]));
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      sources.push(source);
      analysers.push(analyser);
    }
    void ctx.resume();

    const data = new Uint8Array(128);
    let raf = 0;
    let lastLabel = "";
    let lastLabelAt = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      let sum = 0;
      let count = 0;
      for (const analyser of analysers) {
        analyser.getByteTimeDomainData(data);
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
          count++;
        }
      }
      const rms = count ? Math.sqrt(sum / count) : 0;
      const level = Math.min(1, rms * 4);

      barsRef.current.forEach((bar, i) => {
        if (!bar) return;
        // Neighbouring bars get a slight phase offset for a wave feel.
        const phase = 0.7 + 0.3 * Math.sin(i * 0.9);
        const h = 4 + level * 44 * phase * (0.75 + ((i * 37) % 10) / 40);
        bar.style.height = `${h.toFixed(1)}px`;
      });

      const now = performance.now();
      if (now - lastLabelAt > 300) {
        const label = level > 0.06 ? "Speaking…" : "Listening…";
        if (label !== lastLabel && labelRef.current) {
          labelRef.current.textContent = label;
          lastLabel = label;
        }
        lastLabelAt = now;
      }
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      sources.forEach((s) => s.disconnect());
      void ctx.close().catch(() => undefined);
    };
  }, [localTrack, botTrack]);

  return (
    <div className="visualizer" aria-hidden="true">
      <div className="bars">
        {Array.from({ length: BAR_COUNT }).map((_, i) => (
          <div
            key={i}
            ref={(el) => {
              barsRef.current[i] = el;
            }}
            className="bar"
            style={{ height: 4 }}
          />
        ))}
      </div>
      <span ref={labelRef} className="viz-label">
        …
      </span>
    </div>
  );
}
