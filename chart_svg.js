function drawMain(crv, acCrv, sD, eD){
  const el = document.getElementById("mC");
  if(!el) return;
  const W = el.clientWidth || 900, H = 330;
  const p = {t:14, r:14, b:24, l:40}, w = W - p.l - p.r, h = H - p.t - p.b;
  const off = ((st.chartOffset || 0) % 365 + 365) % 365;

  // Rotește datele pe axa X în funcție de chartOffset, normalizând la 100 la începutul vizual al graficului
  const baseSx = crv[off] || 100;
  const baseAc = acCrv[off] || 100;
  const rCrv = new Array(365), rAc = new Array(365);
  for(let i=0; i<365; i++){
    const doy = (off + i) % 365;
    rCrv[i] = (crv[doy] / baseSx) * 100;
    rAc[i]  = (acCrv[doy] / baseAc) * 100;
  }

  const allV = rCrv.concat(rAc);
  let mn = Math.min(...allV), mx = Math.max(...allV);
  const pad = Math.max(1, (mx - mn) * 0.08);
  mn -= pad; mx += pad;
  const x = i => p.l + (i / 364) * w;
  const y = v => p.t + (1 - (v - mn) / (mx - mn)) * h;

  let svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;

  // Grilă orizontală
  const steps = 5;
  for(let k=0; k<=steps; k++){
    const v = mn + (k / steps) * (mx - mn), yy = y(v);
    svg += `<line x1="${p.l}" y1="${yy}" x2="${W-p.r}" y2="${yy}" stroke="#f1f5f9" stroke-width="1"/>`;
    svg += `<text x="${p.l-6}" y="${yy+3.5}" text-anchor="end" font-size="10" fill="#94a3b8">${v.toFixed(0)}</text>`;
  }

  // Etichetele lunilor rotite odată cu graficul
  let mAcc = 0;
  for(let m=0; m<12; m++){
    const mStartDoy = mAcc;
    const mMidDoy = (mAcc + Math.floor(mDays[m] / 2)) % 365;
    const visStart = (mStartDoy - off + 365) % 365;
    const visMid   = (mMidDoy - off + 365) % 365;
    svg += `<line x1="${x(visStart)}" y1="${p.t}" x2="${x(visStart)}" y2="${H-p.b}" stroke="#f8fafc" stroke-width="1"/>`;
    svg += `<text x="${x(visMid)}" y="${H-7}" text-anchor="middle" font-size="10.5" fill="#64748b">${mNames[m]}</text>`;
    mAcc += mDays[m];
  }

  // Selecția de calcul (sD -> eD) deplasată odată cu graficul
  const vs = (sD - off + 365) % 365;
  const ve = (eD - off + 365) % 365;
  const hlCol = st.dir === "long" ? "rgba(0,155,176,0.13)" : "rgba(224,72,62,0.13)";
  if(ve >= vs){
    svg += `<rect x="${x(vs)}" y="${p.t}" width="${Math.max(2, x(ve)-x(vs))}" height="${h}" fill="${hlCol}"/>`;
  } else {
    svg += `<rect x="${x(vs)}" y="${p.t}" width="${Math.max(1, x(364)-x(vs))}" height="${h}" fill="${hlCol}"/>`;
    svg += `<rect x="${p.l}" y="${p.t}" width="${Math.max(1, x(ve)-p.l)}" height="${h}" fill="${hlCol}"/>`;
  }
  svg += `<line x1="${x(vs)}" y1="${p.t}" x2="${x(vs)}" y2="${H-p.b}" stroke="#1e293b" stroke-width="1.5"/>`;
  svg += `<line x1="${x(ve)}" y1="${p.t}" x2="${x(ve)}" y2="${H-p.b}" stroke="#1e293b" stroke-width="1.5"/>`;

  // Curba 4Y Alpha (mov) și Curba Seasonax (turcoaz)
  const ptsAc = rAc.map((v,i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const ptsSx = rCrv.map((v,i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  svg += `<polyline fill="none" stroke="#4f46e5" stroke-width="1.5" opacity="0.85" points="${ptsAc}"/>`;
  svg += `<polyline fill="none" stroke="#009bb0" stroke-width="1.8" points="${ptsSx}"/>`;
  svg += `</svg>`;

  const tip = document.getElementById("tip");
  el.innerHTML = (tip ? tip.outerHTML : `<div class="tip" id="tip"></div>`) + svg;

  const tEl = document.getElementById("tip");
  const posToDoy = cx => {
    const r = el.getBoundingClientRect();
    const visIdx = Math.max(0, Math.min(364, Math.round(((cx - r.left - p.l) / w) * 364)));
    return (off + visIdx) % 365;
  };

  el.onmousedown = e => { st.drag = true; st.anc = posToDoy(e.clientX); st.sDoy = st.anc; st.eDoy = st.anc; calc(); };
  window.onmouseup = () => { st.drag = false; };
  el.onmousemove = e => {
    const doy = posToDoy(e.clientX);
    if(st.drag){
      st.sDoy = st.anc;
      st.eDoy = doy;
      calc();
    }
    if(tEl){
      const r = el.getBoundingClientRect();
      tEl.style.display = "block";
      tEl.style.left = Math.min(W - 140, Math.max(10, e.clientX - r.left + 12)) + "px";
      tEl.style.top = Math.max(8, e.clientY - r.top - 24) + "px";
      tEl.textContent = doyToStr(doy) + " • SX: " + crv[doy].toFixed(1) + " | 4Y: " + acCrv[doy].toFixed(1);
    }
  };
  el.onmouseleave = () => { if(tEl) tEl.style.display = "none"; };
}

function drawSub(dailyCum, rows){
  const cEl = document.getElementById("cumC"), bEl = document.getElementById("barC");
  if(!cEl || !bEl || !rows || !rows.length) return;

  // 1. Cumulative profit
  const W1 = cEl.clientWidth || 440, H = 155, p = {t:14, r:12, b:22, l:38};
  const w1 = W1 - p.l - p.r, h = H - p.t - p.b;
  let sxEq = 100, acEq = 100;
  const sxPts = [100], acPts = [100], lbls = [""];
  rows.forEach(r => {
    sxEq *= (1 + r.pct / 100);
    acEq *= (1 + r.qPct / 100);
    sxPts.push(sxEq);
    acPts.push(acEq);
    lbls.push(String(r.yr).slice(-2));
  });
  const allC = sxPts.concat(acPts);
  let mn1 = Math.min(...allC), mx1 = Math.max(...allC);
  const pad1 = Math.max(1, (mx1 - mn1) * 0.1); mn1 -= pad1; mx1 += pad1;
  const x1 = i => p.l + (i / Math.max(1, sxPts.length - 1)) * w1;
  const y1 = v => p.t + (1 - (v - mn1) / (mx1 - mn1)) * h;

  let s1 = `<svg width="${W1}" height="${H}" viewBox="0 0 ${W1} ${H}">`;
  for(let k=0; k<=3; k++){
    const v = mn1 + (k/3)*(mx1-mn1), yy = y1(v);
    s1 += `<line x1="${p.l}" y1="${yy}" x2="${W1-p.r}" y2="${yy}" stroke="#f1f5f9"/>`;
    s1 += `<text x="${p.l-5}" y="${yy+3}" text-anchor="end" font-size="9.5" fill="#94a3b8">${v.toFixed(0)}</text>`;
  }
  lbls.forEach((lb, i) => {
    if(lb) s1 += `<text x="${x1(i)}" y="${H-6}" text-anchor="middle" font-size="9.5" fill="#64748b">${lb}</text>`;
  });
  s1 += `<polyline fill="none" stroke="#4f46e5" stroke-width="1.6" points="${acPts.map((v,i)=>`${x1(i).toFixed(1)},${y1(v).toFixed(1)}`).join(" ")}"/>`;
  s1 += `<polyline fill="none" stroke="#009bb0" stroke-width="1.8" points="${sxPts.map((v,i)=>`${x1(i).toFixed(1)},${y1(v).toFixed(1)}`).join(" ")}"/>`;
  s1 += `</svg>`;
  cEl.innerHTML = s1;

  // 2. Individual returns (grouped bars: Seasonax vs 4Y Alpha)
  const W2 = bEl.clientWidth || 440, w2 = W2 - p.l - p.r;
  const allB = rows.flatMap(r => [r.pct, r.qPct, 0]);
  let mn2 = Math.min(...allB), mx2 = Math.max(...allB);
  const pad2 = Math.max(1, (mx2 - mn2) * 0.12); mn2 -= pad2; mx2 += pad2;
  const y2 = v => p.t + (1 - (v - mn2) / (mx2 - mn2)) * h;
  const y0 = y2(0);

  let s2 = `<svg width="${W2}" height="${H}" viewBox="0 0 ${W2} ${H}">`;
  for(let k=0; k<=3; k++){
    const v = mn2 + (k/3)*(mx2-mn2), yy = y2(v);
    s2 += `<line x1="${p.l}" y1="${yy}" x2="${W2-p.r}" y2="${yy}" stroke="#f1f5f9"/>`;
    s2 += `<text x="${p.l-5}" y="${yy+3}" text-anchor="end" font-size="9.5" fill="#94a3b8">${v.toFixed(0)}</text>`;
  }
  s2 += `<line x1="${p.l}" y1="${y0}" x2="${W2-p.r}" y2="${y0}" stroke="#cbd5e1"/>`;

  const slotW = w2 / rows.length;
  const bw = Math.min(28, slotW * 0.36);
  rows.forEach((r, i) => {
    const cx = p.l + (i + 0.5) * slotW;
    const hSx = Math.abs(y2(r.pct) - y0), topSx = Math.min(y2(r.pct), y0);
    const hAc = Math.abs(y2(r.qPct) - y0), topAc = Math.min(y2(r.qPct), y0);
    const colSx = r.pct >= 0 ? "#009bb0" : "#e0483e";
    const colAc = r.qPct >= 0 ? "#6366f1" : "#f43f5e";
    s2 += `<rect x="${cx - bw - 1}" y="${topSx}" width="${bw}" height="${Math.max(1, hSx)}" fill="${colSx}" rx="1.5"/>`;
    s2 += `<rect x="${cx + 1}" y="${topAc}" width="${bw}" height="${Math.max(1, hAc)}" fill="${colAc}" rx="1.5"/>`;
    s2 += `<text x="${cx}" y="${H-6}" text-anchor="middle" font-size="9.5" fill="#64748b">${String(r.yr).slice(-2)}</text>`;
  });
  s2 += `</svg>`;
  bEl.innerHTML = s2;
}
