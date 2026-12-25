function drawMain(sxArr, alArr, viewAnchor){
  const el = document.getElementById("mC");
  if(!el || !sxArr || !sxArr.length) return;
  const tip = document.getElementById("tip");
  const W = el.clientWidth || 900;
  const H = el.clientHeight || 330;
  const padL = 42, padR = 16, padT = 14, padB = 26;
  const pW = Math.max(10, W - padL - padR);
  const pH = Math.max(10, H - padT - padB);

  const allVals = [...sxArr, ...(alArr || [])].filter(v => isFinite(v));
  let minV = Math.min(...allVals);
  let maxV = Math.max(...allVals);
  if(maxV - minV < 1){ minV -= 0.5; maxV += 0.5; }
  const margin = (maxV - minV) * 0.08;
  minV -= margin;
  maxV += margin;

  const toX = i => padL + (i / 364) * pW;
  const toY = v => padT + ((maxV - v) / (maxV - minV)) * pH;

  let gridHtml = "";
  const steps = 5;
  for(let g = 0; g <= steps; g++){
    const v = minV + (g / steps) * (maxV - minV);
    const y = toY(v).toFixed(1);
    gridHtml += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#f1f5f9" stroke-width="1"/>`;
    gridHtml += `<text x="${padL - 6}" y="${Number(y) + 3.5}" text-anchor="end" font-size="10" fill="#94a3b8">${v.toFixed(0)}</text>`;
  }

  const mNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const mDays = [0,31,59,90,120,151,181,212,243,273,304,334];
  let mHtml = "";
  for(let i = 0; i < 365; i++){
    const doy = (viewAnchor + i) % 365;
    const mIdx = mDays.indexOf(doy);
    if(mIdx !== -1){
      const x = toX(i).toFixed(1);
      mHtml += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${H - padB}" stroke="#f1f5f9" stroke-width="1"/>`;
      mHtml += `<text x="${Number(x) + 4}" y="${H - 8}" font-size="10" fill="#64748b">${mNames[mIdx]}</text>`;
    }
  }

  const sOff = (st.sDoy - viewAnchor + 365) % 365;
  const wLen = ((st.eDoy - st.sDoy + 365) % 365) + 1;
  const eOff = Math.min(364, sOff + wLen - 1);
  let shadeHtml = "";
  if(sOff + wLen <= 365){
    const x1 = toX(sOff).toFixed(1);
    const x2 = toX(eOff).toFixed(1);
    shadeHtml = `
      <rect x="${x1}" y="${padT}" width="${Math.max(2, x2 - x1)}" height="${pH}" fill="rgba(0,155,176,0.11)"/>
      <line x1="${x1}" y1="${padT}" x2="${x1}" y2="${H - padB}" stroke="#334155" stroke-width="1.3"/>
      <line x1="${x2}" y1="${padT}" x2="${x2}" y2="${H - padB}" stroke="#334155" stroke-width="1.3"/>
    `;
  } else {
    const x1 = toX(sOff).toFixed(1);
    const xEnd = toX(364).toFixed(1);
    const x0 = toX(0).toFixed(1);
    const x2 = toX((sOff + wLen - 1) % 365).toFixed(1);
    shadeHtml = `
      <rect x="${x1}" y="${padT}" width="${Math.max(2, xEnd - x1)}" height="${pH}" fill="rgba(0,155,176,0.11)"/>
      <rect x="${x0}" y="${padT}" width="${Math.max(2, x2 - x0)}" height="${pH}" fill="rgba(0,155,176,0.11)"/>
      <line x1="${x1}" y1="${padT}" x2="${x1}" y2="${H - padB}" stroke="#334155" stroke-width="1.3"/>
      <line x1="${x2}" y1="${padT}" x2="${x2}" y2="${H - padB}" stroke="#334155" stroke-width="1.3"/>
    `;
  }

  const ptsSx = sxArr.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(" ");
  const ptsAl = alArr && alArr.length === sxArr.length
    ? alArr.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(" ")
    : "";

  let areaHtml = "";
  if(ptsAl){
    const polyPts = [
      ...sxArr.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`),
      ...alArr.slice().reverse().map((v, ri) => {
        const i = alArr.length - 1 - ri;
        return `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`;
      })
    ].join(" ");
    areaHtml = `<polygon points="${polyPts}" fill="rgba(0,155,176,0.10)"/>`;
  }

  el.innerHTML = `
    <svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      ${gridHtml}
      ${mHtml}
      ${shadeHtml}
      ${areaHtml}
      ${ptsAl ? `<polyline fill="none" stroke="#4f46e5" stroke-width="1.6" points="${ptsAl}"/>` : ""}
      <polyline fill="none" stroke="#009bb0" stroke-width="1.8" points="${ptsSx}"/>
      <line id="hoverLn" x1="0" y1="${padT}" x2="0" y2="${H - padB}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3,3" style="display:none"/>
    </svg>
  `;
  if(tip) el.appendChild(tip);

  let dragStartIdx = null;
  const idxFromMouse = ev => {
    const rect = el.getBoundingClientRect();
    const rx = Math.max(padL, Math.min(W - padR, ev.clientX - rect.left));
    return Math.round(((rx - padL) / pW) * 364);
  };

  el.onmousedown = ev => {
    dragStartIdx = idxFromMouse(ev);
  };
  el.onmouseup = ev => {
    if(dragStartIdx === null) return;
    const endIdx = idxFromMouse(ev);
    const d1 = (viewAnchor + Math.min(dragStartIdx, endIdx)) % 365;
    const d2 = (viewAnchor + Math.max(dragStartIdx, endIdx)) % 365;
    dragStartIdx = null;
    if(Math.abs(endIdx - ((d1 - viewAnchor + 365) % 365)) >= 1){
      st.sDoy = d1;
      st.eDoy = d2;
      if(typeof calc === "function") calc();
    }
  };
  el.onmousemove = ev => {
    const idx = idxFromMouse(ev);
    const doy = (viewAnchor + idx) % 365;
    const hLn = document.getElementById("hoverLn");
    if(hLn){
      const x = toX(idx).toFixed(1);
      hLn.setAttribute("x1", x);
      hLn.setAttribute("x2", x);
      hLn.style.display = "block";
    }
    if(tip){
      const vSx = sxArr[idx] ? (sxArr[idx] - 100).toFixed(2) : "0.00";
      const vAl = (alArr && alArr[idx]) ? (alArr[idx] - 100).toFixed(2) : vSx;
      tip.style.display = "block";
      tip.style.left = Math.min(W - 165, Math.max(8, toX(idx) + 10)) + "px";
      tip.style.top = "12px";
      tip.textContent = `${doyToStr(doy)} • SX: ${Number(vSx) >= 0 ? "+" : ""}${vSx}% | 4Y: ${Number(vAl) >= 0 ? "+" : ""}${vAl}%`;
    }
  };
  el.onmouseleave = () => {
    dragStartIdx = null;
    const hLn = document.getElementById("hoverLn");
    if(hLn) hLn.style.display = "none";
    if(tip) tip.style.display = "none";
  };
}

function drawSub(trades){
  const cumEl = document.getElementById("cumC");
  const barEl = document.getElementById("barC");
  if(!cumEl || !barEl) return;

  if(!trades || !trades.length){
    cumEl.innerHTML = "";
    barEl.innerHTML = "";
    return;
  }

  // 1. CUMULATIVE PROFIT
  const cW = cumEl.clientWidth || 440;
  const cH = cumEl.clientHeight || 155;
  const padL = 38, padR = 14, padT = 12, padB = 22;
  const pW = Math.max(10, cW - padL - padR);
  const pH = Math.max(10, cH - padT - padB);

  let eqSx = 100, eqAl = 100;
  const ptsSx = [100], ptsAl = [100];
  trades.forEach(t => {
    eqSx *= (1 + t.pct / 100);
    const vf = t.volFactor || 1;
    eqAl *= (1 + (t.pct * vf) / 100);
    ptsSx.push(eqSx);
    ptsAl.push(eqAl);
  });

  const allC = [...ptsSx, ...ptsAl];
  let cMin = Math.min(...allC), cMax = Math.max(...allC);
  if(cMax - cMin < 1){ cMin -= 0.5; cMax += 0.5; }
  const cM = (cMax - cMin) * 0.1;
  cMin -= cM; cMax += cM;

  const toCX = i => padL + (i / Math.max(1, ptsSx.length - 1)) * pW;
  const toCY = v => padT + ((cMax - v) / (cMax - cMin)) * pH;

  let cGrid = "";
  for(let g = 0; g <= 3; g++){
    const v = cMin + (g / 3) * (cMax - cMin);
    const y = toCY(v).toFixed(1);
    cGrid += `<line x1="${padL}" y1="${y}" x2="${cW - padR}" y2="${y}" stroke="#f1f5f9" stroke-width="1"/>`;
    cGrid += `<text x="${padL - 5}" y="${Number(y) + 3}" text-anchor="end" font-size="9.5" fill="#94a3b8">${v.toFixed(0)}</text>`;
  }

  let cLabels = "";
  const stepLbl = Math.max(1, Math.ceil(trades.length / 8));
  trades.forEach((t, i) => {
    if(i % stepLbl === 0 || i === trades.length - 1){
      const x = toCX(i + 1).toFixed(1);
      cLabels += `<text x="${x}" y="${cH - 6}" text-anchor="middle" font-size="9.5" fill="#64748b">${String(t.yr).slice(-2)}</text>`;
    }
  });

  const polySx = ptsSx.map((v, i) => `${toCX(i).toFixed(1)},${toCY(v).toFixed(1)}`).join(" ");
  const polyAl = ptsAl.map((v, i) => `${toCX(i).toFixed(1)},${toCY(v).toFixed(1)}`).join(" ");

  cumEl.innerHTML = `
    <svg width="100%" height="100%" viewBox="0 0 ${cW} ${cH}">
      ${cGrid}
      <line x1="${padL}" y1="${toCY(100).toFixed(1)}" x2="${cW - padR}" y2="${toCY(100).toFixed(1)}" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="2,2"/>
      <polyline fill="none" stroke="#4f46e5" stroke-width="1.5" points="${polyAl}"/>
      <polyline fill="none" stroke="#009bb0" stroke-width="1.8" points="${polySx}"/>
      ${cLabels}
    </svg>
  `;

  // 2. INDIVIDUAL RETURNS (BARE LĂȚITE STIL SEASONAX)
  const bW = barEl.clientWidth || 440;
  const bH = barEl.clientHeight || 155;
  const bpW = Math.max(10, bW - padL - padR);
  const bpH = Math.max(10, bH - padT - padB);

  const vals = trades.map(t => t.pct);
  let bMin = Math.min(0, ...vals);
  let bMax = Math.max(0, ...vals);
  if(bMax - bMin < 1){ bMin -= 1; bMax += 1; }
  const bM = (bMax - bMin) * 0.12;
  bMin -= bM; bMax += bM;

  const toBY = v => padT + ((bMax - v) / (bMax - bMin)) * bpH;
  const zeroY = toBY(0);

  let bGrid = "";
  for(let g = 0; g <= 3; g++){
    const v = bMin + (g / 3) * (bMax - bMin);
    const y = toBY(v).toFixed(1);
    bGrid += `<line x1="${padL}" y1="${y}" x2="${bW - padR}" y2="${y}" stroke="#f1f5f9" stroke-width="1"/>`;
    bGrid += `<text x="${padL - 5}" y="${Number(y) + 3}" text-anchor="end" font-size="9.5" fill="#94a3b8">${v.toFixed(0)}%</text>`;
  }

  const slotW = bpW / trades.length;
  // Bare late (~76% din lățimea slotului, cu spațiu aerisit între ele exact ca în Seasonax)
  const barW = Math.max(6, Math.min(48, slotW * 0.76));

  let barsHtml = "";
  trades.forEach((t, i) => {
    const cx = padL + (i + 0.5) * slotW;
    const x = (cx - barW / 2).toFixed(1);
    const valY = toBY(t.pct);
    const y = Math.min(zeroY, valY).toFixed(1);
    const h = Math.max(2, Math.abs(valY - zeroY)).toFixed(1);
    const fill = t.pct >= 0 ? "#2da6be" : "#dd4b39";

    barsHtml += `<rect x="${x}" y="${y}" width="${barW.toFixed(1)}" height="${h}" fill="${fill}" rx="1"><title>${t.yr}: ${fmtPct(t.pct)}</title></rect>`;
    if(i % stepLbl === 0 || i === trades.length - 1){
      barsHtml += `<text x="${cx.toFixed(1)}" y="${bH - 6}" text-anchor="middle" font-size="9.5" fill="#64748b">${String(t.yr).slice(-2)}</text>`;
    }
  });

  barEl.innerHTML = `
    <svg width="100%" height="100%" viewBox="0 0 ${bW} ${bH}">
      ${bGrid}
      <line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${bW - padR}" y2="${zeroY.toFixed(1)}" stroke="#cbd5e1" stroke-width="1"/>
      ${barsHtml}
    </svg>
  `;
}
