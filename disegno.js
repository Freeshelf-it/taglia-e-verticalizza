// Taglia e Verticalizza – come si disegna ogni fotogramma (licenza MIT, FreeShelf)
// La stessa funzione serve per l'anteprima e per il video finale: quello che vedi è quello che esce.

export const FORMATI = { "9:16": [9, 16], "1:1": [1, 1], "4:5": [4, 5], "16:9": [16, 9] };
export const FONT = { anton: "Anton", archivo: "Archivo", atkinson: "Atkinson" };
const PESO = { anton: "400", archivo: "800", atkinson: "700" };

/* sorgente: { w, h, disegna(ctx, sx, sy, sw, sh, dx, dy, dw, dh) } */
export function disegnaFotogramma(ctx, W, H, sorgente, t, s, piccola) {
  const { w, h } = sorgente;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  // 1. sfondo e video
  const copri = Math.max(W / w, H / h), contieni = Math.min(W / w, H / h);
  if (s.adatta === "riempi") {
    const k = copri * s.zoom, dw = w * k, dh = h * k;
    const x = (W - dw) * s.panX, y = (H - dh) * s.panY;
    sorgente.disegna(ctx, 0, 0, w, h, x, y, dw, dh);
  } else {
    if (s.adatta === "sfocato") {
      // sfocatura economica: si rimpicciolisce molto e si ringrandisce, poi un filo di filtro
      const p = piccola || (piccola = document.createElement("canvas"));
      p.width = 48; p.height = Math.max(8, Math.round(48 * H / W));
      const pc = p.getContext("2d"); const kk = Math.max(p.width / w, p.height / h);
      sorgente.disegna(pc, 0, 0, w, h, (p.width - w * kk) / 2, (p.height - h * kk) / 2, w * kk, h * kk);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
      ctx.filter = `blur(${Math.round(W / 90)}px) brightness(.8)`;
      ctx.drawImage(p, -W * .05, -H * .05, W * 1.1, H * 1.1);
      ctx.filter = "none";
    } else { ctx.fillStyle = s.colore; ctx.fillRect(0, 0, W, H); }
    const k = contieni * s.zoom, dw = w * k, dh = h * k;
    sorgente.disegna(ctx, 0, 0, w, h, (W - dw) / 2 + (s.panX - .5) * Math.max(0, dw - W), (H - dh) / 2 + (s.panY - .5) * Math.max(0, dh - H), dw, dh);
  }
  // 2. titolo in alto
  if (s.titolo && s.titolo.trim()) disegnaTitolo(ctx, W, H, s);
  // 3. sottotitoli
  const cap = didascaliaA(s.sottotitoli, t, s.parole);
  if (cap) disegnaDidascalia(ctx, W, H, cap, s);
  ctx.restore();
}

/* quale testo va mostrato al tempo t; con "parole" > 0 si mostrano poche parole alla volta, stile social */
export function didascaliaA(segmenti, t, parole) {
  const seg = segmenti.find(x => t >= x.inizio && t < x.fine);
  if (!seg) return null;
  const tutte = seg.testo.trim().split(/\s+/).filter(Boolean);
  if (!parole) return { parole: tutte, attiva: indiceParola(tutte, seg, t) };
  // gruppi di poche parole, con durata proporzionale alla lunghezza
  const gruppi = []; for (let i = 0; i < tutte.length; i += parole) gruppi.push(tutte.slice(i, i + parole));
  const lun = gruppi.map(g => g.join(" ").length + 2), tot = lun.reduce((a, b) => a + b, 0);
  let a = seg.inizio;
  for (let i = 0; i < gruppi.length; i++) {
    const b = a + (seg.fine - seg.inizio) * lun[i] / tot;
    if (t < b || i === gruppi.length - 1) return { parole: gruppi[i], attiva: indiceParola(gruppi[i], { inizio: a, fine: b }, t) };
    a = b;
  }
  return null;
}
function indiceParola(parole, seg, t) {
  const lun = parole.map(p => p.length + 1), tot = lun.reduce((a, b) => a + b, 0);
  let x = (t - seg.inizio) / Math.max(.01, seg.fine - seg.inizio) * tot;
  for (let i = 0; i < lun.length; i++) { x -= lun[i]; if (x < 0) return i; }
  return lun.length - 1;
}

function righe(ctx, parole, maxW) {
  // va a capo quando la riga supera la larghezza; ogni riga ricorda l'indice della sua prima parola
  const out = []; let r = [], da = 0;
  parole.forEach((p, i) => {
    if (r.length && ctx.measureText([...r, p].join(" ")).width > maxW) { out.push({ parole: r, da }); r = []; da = i; }
    r.push(p);
  });
  if (r.length) out.push({ parole: r, da });
  return out;
}

function disegnaDidascalia(ctx, W, H, cap, s) {
  const base = W * s.dimensione / 100;
  const font = FONT[s.font] || "Anton";
  ctx.font = `${PESO[s.font] || 700} ${base}px "${font}", Impact, sans-serif`;
  ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.lineJoin = "round";
  const parole = s.maiuscolo ? cap.parole.map(p => p.toLocaleUpperCase("it-IT")) : cap.parole;
  const rr = righe(ctx, parole, W * .8);
  const alt = base * 1.18, totH = rr.length * alt;
  const cy = H * s.posizione - totH / 2;
  rr.forEach((r, n) => {
    // spazio tra parole un po' più largo del normale: la parola attiva si ingrandisce e non deve toccare le vicine
    const spazio = Math.max(ctx.measureText(" ").width, base * .26);
    // la parola attiva è ingrandita del 10%: le si riserva lo spazio in più, così non tocca le vicine
    const larghezze = r.parole.map((p, j) => ctx.measureText(p).width * (s.stile === "social" && r.da + j === cap.attiva ? 1.1 : 1));
    const larg = larghezze.reduce((a, b) => a + b, 0) + spazio * (r.parole.length - 1);
    const x0 = (W - larg) / 2, y = cy + n * alt + alt / 2;
    if (s.stile === "riquadro" || s.stile === "evidenziatore") {
      const pad = base * .28;
      ctx.fillStyle = s.stile === "riquadro" ? "rgba(0,0,0,.72)" : "#ffd23f";
      rettangoloTondo(ctx, x0 - pad, y - alt / 2 + base * .02, larg + pad * 2, alt - base * .04, base * .18); ctx.fill();
    }
    // due passate: prima tutti i contorni, poi i riempimenti, così il contorno di una parola non copre la vicina
    for (const passata of ["contorno", "riempimento"]) {
      let x = x0;
      r.parole.forEach((p, j) => {
        const attiva = s.stile === "social" && r.da + j === cap.attiva, wpar = larghezze[j] / (attiva ? 1.1 : 1);
        ctx.save(); ctx.translate(x + larghezze[j] / 2, y); if (attiva) ctx.scale(1.1, 1.1);
        if (passata === "contorno") {
          if (s.stile === "classico" || s.stile === "social") { ctx.lineWidth = base * (s.stile === "social" ? .2 : .14); ctx.strokeStyle = "#000"; ctx.strokeText(p, -wpar / 2, 0); }
        } else {
          ctx.fillStyle = s.stile === "evidenziatore" ? "#16131c" : attiva ? "#ffd23f" : "#ffffff";
          ctx.fillText(p, -wpar / 2, 0);
        }
        ctx.restore();
        x += larghezze[j] + spazio;
      });
    }
  });
}
function disegnaTitolo(ctx, W, H, s) {
  const base = W * .062;
  ctx.font = `800 ${base}px "Archivo", sans-serif`; ctx.textBaseline = "middle"; ctx.textAlign = "center";
  const parole = s.titolo.trim().split(/\s+/), rr = righe(ctx, parole, W * .8), alt = base * 1.25;
  const y0 = H * .1;
  const larg = Math.max(...rr.map(r => ctx.measureText(r.parole.join(" ")).width));
  const pad = base * .45;
  ctx.fillStyle = "#ffffff";
  rettangoloTondo(ctx, (W - larg) / 2 - pad, y0 - pad, larg + pad * 2, rr.length * alt + pad * 2 - base * .25, base * .3); ctx.fill();
  ctx.fillStyle = "#16131c";
  rr.forEach((r, n) => ctx.fillText(r.parole.join(" "), W / 2, y0 + n * alt + alt / 2 - base * .1));
}
function rettangoloTondo(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/* SRT: lettura e scrittura */
export function leggiSrt(testo) {
  const t = s => { const m = s.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000 : 0; };
  return testo.replace(/\r/g, "").split(/\n\s*\n/).map(b => {
    const r = b.trim().split("\n"); const i = r.findIndex(x => x.includes("-->")); if (i < 0) return null;
    const [a, z] = r[i].split("-->");
    return { inizio: t(a), fine: t(z), testo: r.slice(i + 1).join(" ").replace(/<[^>]+>/g, "").trim() };
  }).filter(x => x && x.testo);
}
export function scriviSrt(seg) {
  const f = s => { const ms = Math.max(0, Math.round(s * 1000)); return `${String(Math.floor(ms / 3600000)).padStart(2, "0")}:${String(Math.floor(ms / 60000) % 60).padStart(2, "0")}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`; };
  return seg.map((x, i) => `${i + 1}\n${f(x.inizio)} --> ${f(x.fine)}\n${x.testo}\n`).join("\n");
}
