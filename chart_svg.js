function drawMain(sxArr, alArr, viewAnchor){
  const el = document.getElementById("mC");
  if(!el || !sxArr || !sxArr.length) return;
  const tip = document.getElementById("tip");
  const W = el.clientWidth || 900;
  const H = el.clientHeight || 330;
  const padL = 42, padR = 16, padT = 14, padB = 26;
  const pW = Math.max(10, W - padL - padR);
  const pH = Math.max(10, H - padT - padB);
  const bottomY = (H - padB).toFixed(1);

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
      mHtml += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${bottomY}" stroke="#f1f5f9" stroke-width="1"/>`;
      mHtml += `<text x="${Number(x) + 4}" y="${H - 8}" font-size="10" fill="#64748b">${mNames[mIdx]}</text>`;
    }
  }

  const sOff = (st.sDoy - viewAnchor + 365) % 365;
  const wLen = ((st.eDoy - st.sDoy + 365) % 365) + 1;
  const eOff = Math.min(364, sOff + wLen - 1);

  const buildFullAreaUnderCurve = arr => {
    const firstX = toX(0).toFixed(1);
    const lastX = toX(arr.length - 1).toFixed(1);
    const linePts = arr.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(" ");
    return `${firstX},${bottomY} ${linePts} ${lastX},${bottomY}`;
  };

  const fullAreaPts = buildFullAreaUnderCurve(sxArr);

  let clipRectsHtml = "";
  let linesHtml = "";
  if(sOff + wLen <= 365){
    const x1 = toX(sOff).toFixed(1);
    const x2 = toX(eOff).toFixed(1);
    const w = Math.max(2, x2 - x1).toFixed(1);
    clipRectsHtml = `
      <rect id="selClip1" x="${x1}" y="${padT}" width="${w}" height="${pH}"/>
      <rect id="selClip2" x="0" y="${padT}" width="0" height="${pH}"/>
    `;
    linesHtml = `
      <line id="selLine1" x1="${x1}" y1="${padT}" x2="${x1}" y2="${bottomY}" stroke="#1e293b" stroke-width="1.4"/>
      <line id="selLine2" x1="${x2}" y1="${padT}" x2="${x2}" y2="${bottomY}" stroke="#1e293b" stroke-width="1.4"/>
    `;
  } else {
    const x1 = toX(sOff).toFixed(1);
    const xEnd = toX(364).toFixed(1);
    const x0 = toX(0).toFixed(1);
    const x2 = toX((sOff + wLen - 1) % 365).toFixed(1);
    clipRectsHtml = `
      <rect id="selClip1" x="${x1}" y="${padT}" width="${Math.max(2, xEnd - x1).toFixed(1)}" height="${pH}"/>
      <rect id="selClip2" x="${x0}" y="${padT}" width="${Math.max(2, x2 - x0).toFixed(1)}" height="${pH}"/>
    `;
    linesHtml = `
      <line id="selLine1" x1="${x1}" y1="${padT}" x2="${x1}" y2="${bottomY}" stroke="#1e293b" stroke-width="1.4"/>
      <line id="selLine2" x1="${x2}" y1="${padT}" x2="${x2}" y2="${bottomY}" stroke="#1e293b" stroke-width="1.4"/>
    `;
  }

  const ptsSx = sxArr.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(" ");
  const ptsAl = alArr && alArr.length === sxArr.length
    ? alArr.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(" ")
    : "";

  el.innerHTML = `
    <svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sxCloudBase" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#009bb0" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="#009bb0" stop-opacity="0.02"/>
        </linearGradient>
        <linearGradient id="sxCloudActive" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#009bb0" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#009bb0" stop-opacity="0.08"/>
        </linearGradient>
        <clipPath id="activeWinClip">
          ${clipRectsHtml}
        </clipPath>
      </defs>
      ${gridHtml}
      ${mHtml}
      <!-- Nor verde continuu sub toată curba până jos -->
      <polygon points="${fullAreaPts}" fill="url(#sxCloudBase)"/>
      <!-- Nor verde accentuat în interiorul ferestrei selectate până jos -->
      <g clip-path="url(#activeWinClip)">
        <polygon points="${fullAreaPts}" fill="url(#sxCloudActive)"/>
      </g>
      ${ptsAl ? `<polyline fill="none" stroke="#4f46e5" stroke-width="1.45" stroke-opacity="0.85" points="${ptsAl}"/>` : ""}
      <!-- Curba verde de bază (mai fină în afara selecției) -->
      <polyline fill="none" stroke="#009bb0" stroke-width="1.3" stroke-opacity="0.50" points="${ptsSx}"/>
      <!-- Curba verde intensă în interiorul ferestrei selectate -->
      <g clip-path="url(#activeWinClip)">
        <polyline fill="none" stroke="#009bb0" stroke-width="2.0" points="${ptsSx}"/>
      </g>
      ${linesHtml}
      <line id="hoverLn" x1="0" y1="${padT}" x2="0" y2="${bottomY}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3,3" style="display:none"/>
    </svg>
  `;
  if(tip) el.appendChild(tip);

  let dragStartIdx = null;
  const idxFromMouse = ev => {
    const rect = el.getBoundingClientRect();
    const rx = Math.max(padL, Math.min(W - padR, ev.clientX - rect.left));
    return Math.round(((rx - padL) / pW) * 364);
  };

  const updateDragVisuals = (idx1, idx2) => {
    const iMin = Math.min(idx1, idx2);
    const iMax = Math.max(idx1, idx2);
    const x1 = toX(iMin);
    const x2 = toX(iMax);

    const ln1 = document.getElementById("selLine1");
    const ln2 = document.getElementById("selLine2");
    const cl1 = document.getElementById("selClip1");
    const cl2 = document.getElementById("selClip2");

    if(ln1){
      ln1.setAttribute("x1", x1.toFixed(1));
      ln1.setAttribute("x2", x1.toFixed(1));
      ln1.setAttribute("stroke", "#009bb0");
      ln1.setAttribute("stroke-width", "1.8");
    }
    if(ln2){
      ln2.setAttribute("x1", x2.toFixed(1));
      ln2.setAttribute("x2", x2.toFixed(1));
      ln2.setAttribute("stroke", "#009bb0");
      ln2.setAttribute("stroke-width", "1.8");
    }
    if(cl1){
      cl1.setAttribute("x", x1.toFixed(1));
      cl1.setAttribute("width", Math.max(2, x2 - x1).toFixed(1));
    }
    if(cl2){
      cl2.setAttribute("width", "0");
    }
  };

  const finishDrag = ev => {
    if(dragStartIdx === null) return;
    const endIdx = idxFromMouse(ev);
    const iMin = Math.min(dragStartIdx, endIdx);
    const iMax = Math.max(dragStartIdx, endIdx);
    const d1 = (viewAnchor + iMin) % 365;
    const d2 = (viewAnchor + iMax) % 365;
    dragStartIdx = null;
    window.removeEventListener("mousemove", onWindowMove);
    window.removeEventListener("mouseup", finishDrag);

    if(iMax - iMin >= 1){
      st.sDoy = d1;
      st.eDoy = d2;
      if(typeof calc === "function") calc();
    } else if(typeof calc === "function"){
      calc();
    }
  };

  const onWindowMove = ev => {
    if(dragStartIdx === null) return;
    const curIdx = idxFromMouse(ev);
    updateDragVisuals(dragStartIdx, curIdx);

    const hLn = document.getElementById("hoverLn");
    if(hLn) hLn.style.display = "none";

    if(tip){
      const iMin = Math.min(dragStartIdx, curIdx);
      const iMax = Math.max(dragStartIdx, curIdx);
      const d1 = (viewAnchor + iMin) % 365;
      const d2 = (viewAnchor + iMax) % 365;
      const daysSel = iMax - iMin + 1;
      tip.style.display = "block";
      tip.style.left = Math.min(W - 190, Math.max(8, toX(curIdx) + 10)) + "px";
      tip.style.top = "12px";
      tip.textContent = `${doyToStr(d1)} – ${doyToStr(d2)} (${daysSel}d)`;
    }
  };

  el.onmousedown = ev => {
    if(ev.button !== 0) return;
    ev.preventDefault();
    dragStartIdx = idxFromMouse(ev);
    updateDragVisuals(dragStartIdx, dragStartIdx);

    const hLn = document.getElementById("hoverLn");
    if(hLn) hLn.style.display = "none";

    if(tip){
      const d1 = (viewAnchor + dragStartIdx) % 365;
      tip.style.display = "block";
      tip.style.left = Math.min(W - 170, Math.max(8, toX(dragStartIdx) + 10)) + "px";
      tip.style.top = "12px";
      tip.textContent = `Start: ${doyToStr(d1)} — trage pentru final`;
    }

    window.addEventListener("mousemove", onWindowMove);
    window.addEventListener("mouseup", finishDrag);
  };

  el.onmousemove = ev => {
    if(dragStartIdx !== null) return;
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
    if(dragStartIdx !== null) return;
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

  const cW = cumEl.clientWidth || 440;
  const cH = cumEl.clientHeight || 155;
  const padL = 38, padR = 14, padT = 12, padB = 22;
  const pW = Math.max(10, cW - padL - padR);
  const pH = Math.max(10, cH - padT - padB);

  let baseSx = 100, baseAl = 100;
  const ptsSx = [100], ptsAl = [100];
  const yrMarkers = [{ idx: 0, yr: trades[0].yr }];

  trades.forEach((t, tIdx) => {
    const vf = t.volFactor || 1;
    const path = (t.pathPcts && t.pathPcts.length > 1) ? t.pathPcts : [0, t.pct];

    for(let j = 1; j < path.length; j++){
      const mv = path[j];
      ptsSx.push(baseSx * (1 + mv / 100));
      ptsAl.push(baseAl * (1 + (mv * vf) / 100));
    }

    baseSx *= (1 + t.pct / 100);
    baseAl *= (1 + (t.pct * vf) / 100);

    if(tIdx + 1 < trades.length){
      yrMarkers.push({ idx: ptsSx.length - 1, yr: trades[tIdx + 1].yr });
    }
  });

  const allC = [...ptsSx, ...ptsAl].filter(v => isFinite(v));
  let cMin = Math.min(...allC), cMax = Math.max(...allC);
  if(cMax - cMin < 1){ cMin -= 0.5; cMax += 0.5; }
  const cM = (cMax - cMin) * 0.1;
  cMin -= cM; cMax += cM;

  const totalPts = Math.max(1, ptsSx.length - 1);
  const toCX = i => padL + (i / totalPts) * pW;
  const toCY = v => padT + ((cMax - v) / (cMax - cMin)) * pH;

  let cGrid = "";
  for(let g = 0; g <= 4; g++){
    const v = cMin + (g / 4) * (cMax - cMin);
    const y = toCY(v).toFixed(1);
    cGrid += `<line x1="${padL}" y1="${y}" x2="${cW - padR}" y2="${y}" stroke="#f1f5f9" stroke-width="1"/>`;
    cGrid += `<text x="${padL - 5}" y="${Number(y) + 3}" text-anchor="end" font-size="9.5" fill="#94a3b8">${v.toFixed(0)}</text>`;
  }

  let cLabels = "";
  const stepYr = Math.max(1, Math.ceil(yrMarkers.length / 10));
  yrMarkers.forEach((m, k) => {
    const x = toCX(m.idx).toFixed(1);
    cLabels += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${cH - padB}" stroke="#f8fafc" stroke-width="1"/>`;
    if(k % stepYr === 0){
      cLabels += `<text x="${x}" y="${cH - 6}" text-anchor="middle" font-size="9.5" fill="#64748b">${String(m.yr).slice(-2)}</text>`;
    }
  });

  const polySx = ptsSx.map((v, i) => `${toCX(i).toFixed(1)},${toCY(v).toFixed(1)}`).join(" ");
  const polyAl = ptsAl.map((v, i) => `${toCX(i).toFixed(1)},${toCY(v).toFixed(1)}`).join(" ");

  cumEl.innerHTML = `
    <svg width="100%" height="100%" viewBox="0 0 ${cW} ${cH}">
      ${cGrid}
      ${cLabels}
      <line x1="${padL}" y1="${toCY(100).toFixed(1)}" x2="${cW - padR}" y2="${toCY(100).toFixed(1)}" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="2,2"/>
      <polyline fill="none" stroke="#4f46e5" stroke-width="1.35" points="${polyAl}"/>
      <polyline fill="none" stroke="#009bb0" stroke-width="1.65" points="${polySx}"/>
    </svg>
  `;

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
  const barW = Math.max(6, Math.min(48, slotW * 0.76));
  const stepLbl = Math.max(1, Math.ceil(trades.length / 10));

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
