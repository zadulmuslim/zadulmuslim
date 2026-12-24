"use client";

/**
 * Draws a passage (Arabic, Bengali and its reference) as a square-ish card
 * image and shares it, or downloads it where sharing files isn't supported.
 */
const W = 1080, PAD = 84;

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  for (const para of text.split(/\n+/)) {
    let line = "";
    for (const w of para.split(/\s+/).filter(Boolean)) {
      const t = line ? `${line} ${w}` : w;
      if (ctx.measureText(t).width > max && line) { out.push(line); line = w; } else line = t;
    }
    if (line) out.push(line);
  }
  return out;
}

export async function shareAsImage({ ar, bn, source, title }: { ar?: string; bn?: string; source: string; title?: string }) {
  const arFont = getComputedStyle(document.documentElement).getPropertyValue("--font-arabic").trim() || "Amiri, serif";
  const bnFont = '"Noto Serif Bengali", serif';
  await Promise.all([document.fonts.load(`44px ${arFont}`, ar ?? "ا"), document.fonts.load(`32px ${bnFont}`, "অ"), document.fonts.load(`600 30px ${bnFont}`, "অ")]).catch(() => {});
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  const inner = W - PAD * 2;

  ctx.font = `44px ${arFont}`;
  let arLines = ar ? wrap(ctx, ar, inner) : [];
  if (arLines.length > 9) arLines = [...arLines.slice(0, 8), "…"];
  ctx.font = `31px ${bnFont}`;
  let bnLines = bn ? wrap(ctx, bn, inner) : [];
  if (bnLines.length > 14) bnLines = [...bnLines.slice(0, 13), bnLines[13]!.replace(/\s*\S+$/, "") + " …"];
  ctx.font = `600 30px ${bnFont}`;
  const titleLines = title ? wrap(ctx, title, inner).slice(0, 2) : [];

  const H = Math.max(1080, 150 + titleLines.length * 46 + (titleLines.length ? 24 : 0) + arLines.length * 82 + (arLines.length && bnLines.length ? 50 : 0) + bnLines.length * 54 + 190);
  c.width = W; c.height = H;

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#f7fafb"); g.addColorStop(1, "#eef1f3");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#0b5f8a"; ctx.fillRect(0, 0, W, 14);
  ctx.strokeStyle = "#e6b740"; ctx.lineWidth = 3; ctx.strokeRect(36, 50, W - 72, H - 100);

  let y = 130;
  ctx.textAlign = "center"; ctx.fillStyle = "#0d3550"; ctx.font = `600 30px ${bnFont}`;
  for (const l of titleLines) { ctx.fillText(l, W / 2, y); y += 46; }
  if (titleLines.length) y += 24;

  ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.font = `44px ${arFont}`; ctx.fillStyle = "#0d3550";
  for (const l of arLines) { y += 56; ctx.fillText(l, W / 2, y); y += 26; }
  ctx.direction = "ltr";
  if (arLines.length && bnLines.length) { y += 20; ctx.strokeStyle = "#d7e1e7"; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(PAD + 120, y); ctx.lineTo(W - PAD - 120, y); ctx.stroke(); ctx.setLineDash([]); y += 30; }

  ctx.textAlign = "left"; ctx.font = `31px ${bnFont}`; ctx.fillStyle = "#24313a";
  for (const l of bnLines) { y += 42; ctx.fillText(l, PAD, y); y += 12; }

  ctx.textAlign = "center"; ctx.fillStyle = "#7a520f"; ctx.font = `600 28px ${bnFont}`;
  ctx.fillText(`– ${source}`, W / 2, H - 150);
  ctx.fillStyle = "#0b5f8a"; ctx.font = `600 26px ${bnFont}`;
  ctx.fillText("যাদুল মুসলিম · zadulmuslim.org", W / 2, H - 92);

  const blob: Blob | null = await new Promise((res) => c.toBlob(res, "image/png"));
  if (!blob) return;
  const file = new File([blob], "zadulmuslim.png", { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.canShare?.({ files: [file] })) { try { await nav.share({ files: [file], title: source }); return; } catch (e) { if ((e as Error).name === "AbortError") return; } }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "zadulmuslim.png"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
