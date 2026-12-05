// Gira in un "worker" separato, così la pagina resta reattiva durante la trascrizione.
// Transformers.js di Hugging Face (licenza Apache 2.0), versione fissa dal CDN jsDelivr
import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js";

env.allowLocalModels = false;                      // il modello si scarica da Hugging Face e resta in memoria nel browser
env.backends.onnx.wasm.wasmPaths = new URL("./vendor/", self.location.href).href;

const MODELLI = { veloce: "onnx-community/whisper-base", preciso: "onnx-community/whisper-small" };
let asr = null, caricato = null;

self.onmessage = async ({ data }) => {
  if (data.tipo !== "trascrivi") return;
  try {
    const nome = MODELLI[data.precisione] || MODELLI.veloce;
    if (caricato !== nome) {
      const file = {};
      asr = await pipeline("automatic-speech-recognition", nome, {
        dtype: "q8", device: "wasm",
        progress_callback: (p) => {
          if (p.status === "progress" && p.total) {
            file[p.file] = [p.loaded, p.total];
            const v = Object.values(file), fatti = v.reduce((t, x) => t + x[0], 0), tot = v.reduce((t, x) => t + x[1], 0);
            self.postMessage({ tipo: "download", fatti, tot });
          }
        }
      });
      caricato = nome;
    }
    self.postMessage({ tipo: "pronto" });
    const audio = data.audio, sr = 16000, blocco = sr * 120;     // blocchi da 2 minuti per mostrare l'avanzamento
    const segmenti = [];
    for (let i = 0; i < audio.length; i += blocco) {
      const pezzo = audio.subarray(i, Math.min(audio.length, i + blocco));
      const opzioni = { task: data.compito, return_timestamps: true, chunk_length_s: 30, stride_length_s: 5 };
      if (data.lingua) opzioni.language = data.lingua;
      const out = await asr(pezzo, opzioni);
      const inizio = i / sr, durata = pezzo.length / sr;
      for (const c of out.chunks || []) {
        const testo = String(c.text || "").trim();
        if (!testo) continue;
        const a = c.timestamp[0] ?? 0, b = c.timestamp[1] ?? durata;
        segmenti.push({ inizio: inizio + a, fine: inizio + Math.max(a + .3, b), testo });
      }
      self.postMessage({ tipo: "avanzamento", fatto: Math.min(1, (i + blocco) / audio.length), segmenti });
    }
    self.postMessage({ tipo: "fine", segmenti });
  } catch (e) {
    self.postMessage({ tipo: "errore", messaggio: String(e && e.message || e) });
  }
};
