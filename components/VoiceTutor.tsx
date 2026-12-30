"use client";

import { useEffect, useState } from "react";
import { PipecatClient } from "@pipecat-ai/client-js";
import { SmallWebRTCTransport } from "@pipecat-ai/small-webrtc-transport";
import {
  PipecatClientAudio,
  PipecatClientProvider,
} from "@pipecat-ai/client-react";
import AcademyApp from "./AcademyApp";

/**
 * Creates the PipecatClient only in the browser (it touches WebRTC/mic
 * APIs), then hands it to the React provider. Server-rendering just
 * shows the shell.
 */
export default function VoiceTutor() {
  const [client, setClient] = useState<PipecatClient | null>(null);

  useEffect(() => {
    const pcClient = new PipecatClient({
      transport: new SmallWebRTCTransport({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      }),
      enableMic: true,
      enableCam: false,
    });
    setClient(pcClient);
    return () => {
      void pcClient.disconnect().catch(() => undefined);
    };
  }, []);

  if (!client) {
    return <div className="academy-loading">Loading Sette…</div>;
  }

  return (
    <PipecatClientProvider client={client}>
      <AcademyApp />
      <PipecatClientAudio />
    </PipecatClientProvider>
  );
}
