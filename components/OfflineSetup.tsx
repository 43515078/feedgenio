"use client";
import { useEffect, useState } from "react";

export default function OfflineSetup() {
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    let alive = true;
    const onMessage = (event: MessageEvent) => {
      if (!alive) return;
      if (event.data?.type === "FEEDGENIO_READY") setStatus("Disponible sin conexión");
      if (event.data?.type === "FEEDGENIO_ERROR") setStatus("Modo sin conexión pendiente: vuelve a abrir con Internet.");
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    async function prepare() {
      try {
        await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
        const registration = await navigator.serviceWorker.ready;
        if (!alive) return;
        const assets = performance.getEntriesByType("resource").map(entry => entry.name);
        registration.active?.postMessage({ type: "FEEDGENIO_PREPARE", assets });
      } catch {
        if (alive) setStatus("No se pudo preparar el modo sin conexión.");
      }
    }
    void prepare();
    window.addEventListener("online", prepare);
    return () => { alive = false; navigator.serviceWorker.removeEventListener("message", onMessage); window.removeEventListener("online", prepare); };
  }, []);
  return status ? <p role="status" style={{ textAlign: "center", fontSize: 12, padding: 8 }}>{status}</p> : null;
}
