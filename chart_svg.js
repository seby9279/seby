function fmtDoyLabel(doy){
  const names = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const days = [31,28,31,30,31,30,31,31,30,31,30,31];
  let d = ((doy % 365) + 365) % 365, m = 0;
  while(m < 11 && d >= days[m]){ d -= days[m]; m++; }
  return String(d + 1).padStart(2, "0") + " " + names[m];
}

function drawMain(sxArr, alArr, viewAnchor){
  const box = document.getElementById("mC");
  if(!box) return;
  if(viewAnchor === undefined || viewAnchor === null){
    viewAnchor = st.viewStartDoy !== undefined ? st.viewStartDoy : (st.sDoy - 140 + 365) % 365;
  }

  const W = Math.max(600, box.clientWidth || 900);
  const H = box.clientHeight || 330;
  const padL = 42, padR = 16, padT = 16, padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const allVals = [...sxArr, ...alArr];
  let minV = Math.min(...allVals, 98);
  let maxV = Math.max(...allVals, 102);
  const margin = (maxV - minV) * 0.08 || 2;
  minV -= margin;
  maxV += margin;

  const xOf = idx => padL + (idx / 364) * plotW;
  const yOf = val => padT + ((maxV - val) / (maxV - minV)) * plotH;

  // Poziția celor 2 linii verticale paralele pe axa X fixă
  const sIdx = (st.sDoy - viewAnchor + 365) % 365;
  const eIdx = (st.eDoy - viewAnchor + 365) % 365;
  const xS = xOf(sIdx);
  const xE = xOf(eIdx);

  let selHighlight = "";
  if(eIdx >= sIdx){
    selHighlight = `<rect x="${xS.toFixed(1)}" y="${padT}" width="${Math.max(2, xE - xS).toFixed(1)}" height="${plotH}" fill="#009bb0" fill-opacity="0.11"/>`;
  } else {
    selHighlight = `
      <rect x="${xS.toFixed(1)}" y="${padT}" width="${Math.max(1, padL + plotW - xS).toFixed(1)}" height="${plotH}" fill="#009bb0" fill-opacity="0.11"/>
      <rect x="${padL}" y="${padT}" width="${Math.max(1, xE - padL).toFixed(1)}" height="${plotH}" fill="#009bb0" fill-opacity="0.11"/>
    `;
  }

  let gridLines = "";
  const steps = 5;
  for(let i = 0; i <= steps; i++){
    const v = minV + (i / steps) * (maxV - minV);
    const y = yOf(v);
    gridLines += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${padL + plotW}" y2="${y.toFixed(1)}" stroke="#f1f5f9" stroke-width="1"/>`;
    gridLines += `<text x="${padL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#94a3b8">${Math.round(v)}</text>`;
  }
  const y100 = yOf(100);
  gridLines += `<line x1="${padL}" y1="${y100.toFixed(1)}" x2="${padL + plotW}" y2="${y100.toFixed(1)}" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="3,3"/>`;

  const mShort = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const monthStarts = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let monthLabels = "";
  for(let k = 0; k < 365; k++){
    const doy = (viewAnchor + k) % 365;
    const mIdx = monthStarts.indexOf(doy);
    if(mIdx !== -1){
      const x = xOf(k);
      monthLabels += `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="#f8fafc" stroke-width="1"/>`;
      monthLabels += `<text x="${(x + 14).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="#64748b">${mShort[mIdx]}</text>`;
    }
  }

  const ptsSx = sxArr.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");
  const ptsAl = alArr.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");

  box.innerHTML = `
    <div class="tip" id="tip"></div>
    <svg id="mainSvg" width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="display:block">
      ${gridLines}
      ${monthLabels}
      ${selHighlight}
      <polyline fill="none" stroke="#4f46e5" stroke-width="1.65" points="${ptsAl}"/>
      <polyline fill="none" stroke="#009bb0" stroke-width="1.85" points="${ptsSx}"/>
      <line x1="${xS.toFixed(1)}" y1="${padT}" x2="${xS.toFixed(1)}" y2="${padT + plotH}" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="${xE.toFixed(1)}" y1="${padT}" x2="${xE.toFixed(1)}" y2="${padT + plotH}" stroke="#0f172a" stroke-width="1.6"/>
      <line id="hoverLine" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="2,2" style="display:none"/>
    </svg>
  `;

  const svg = document.getElementById("mainSvg");
  const tip = document.getElementById("tip");
  const hoverLine = document.getElementById("hoverLine");

  const clientXToDoy = clientX => {
    const rect = svg.getBoundingClientRect();
    const relX = Math.max(padL, Math.min(padL + plotW, ((clientX - rect.left) / rect.width) * W));
    const idx = Math.round(((relX - padL) / plotW) * 364);
    return { idx, doy: (viewAnchor + idx) % 365, svgX: relX };
  };

  svg.onmousedown = e => {
    if(e.button !== 0) return;
    const { doy } = clientXToDoy(e.clientX);
    st.drag = true;
    st.anc = doy;
    st.sDoy = doy;
    st.eDoy = (doy + 1) % 365;
    calc();
  };

  svg.onmousemove = e => {
    const { idx, doy, svgX } = clientXToDoy(e.clientX);
    if(hoverLine){
      hoverLine.setAttribute("x1", svgX.toFixed(1));
      hoverLine.setAttribute("x2", svgX.toFixed(1));
      hoverLine.style.display = "block";
    }
    if(tip){
      tip.style.display = "block";
      tip.textContent = `${fmtDoyLabel(doy)}: SX ${sxArr[idx].toFixed(2)} | 4Y ${alArr[idx].toFixed(2)}`;
      const rect = box.getBoundingClientRect();
      const leftPx = Math.min(rect.width - 170, Math.max(10, e.clientX - rect.left + 10));
      tip.style.left = leftPx + "px";
      tip.style.top = "8px";
    }
    if(st.drag && doy !== st.anc){
      st.sDoy = st.anc;
      st.eDoy = doy;
      calc();
    }
  };

  svg.onmouseleave = () => {
    if(tip) tip.style.display = "none";
    if(hoverLine) hoverLine.style.display = "none";
  };
}

window.addEventListener("mouseup", () => {
  if(st.drag) st.drag = false;
});

function drawSub(trades){
  const cumBox = document.getElementById("cumC");
  const barBox = document.getElementById("barC");
  if(!cumBox || !barBox) return;

  if(!trades || !trades.length){
    cumBox.innerHTML = "";
    barBox.innerHTML = "";
    return;
  }

  const cW = Math.max(300, cumBox.clientWidth || 450);
  const cH = cumBox.clientHeight || 155;
  const pL = 36, pR = 12, pT = 12, pB = 22;
  const pw = cW - pL - pR, ph = cH - pT - pB;

  let curSx = 100, curAl = 100;
  const cumSx = [100], cumAl = [100];
  trades.forEach(t => {
    curSx *= (1 + t.pct / 100);
    curAl *= (1 + t.quantPct / 100);
    cumSx.push(curSx);
    cumAl.push(curAl);
  });

  const cAll = [...cumSx, ...cumAl];
  const cMin = Math.min(...cAll) * 0.98;
  const cMax = Math.max(...cAll) * 1.02;
  const cxOf = i => pL + (i / Math.max(1, cumSx.length - 1)) * pw;
  const cyOf = v => pT + ((cMax - v) / Math.max(0.01, cMax - cMin)) * ph;

  let cGrid = "";
  for(let i = 0; i <= 3; i++){
    const v = cMin + (i / 3) * (cMax - cMin);
    const y = cyOf(v);
    cGrid += `<line x1="${pL}" y1="${y.toFixed(1)}" x2="${pL + pw}" y2="${y.toFixed(1)}" stroke="#f1f5f9"/>`;
    cGrid += `<text x="${pL - 5}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="#94a3b8">${Math.round(v)}</text>`;
  }
  const cPtsSx = cumSx.map((v, i) => `${cxOf(i).toFixed(1)},${cyOf(v).toFixed(1)}`).join(" ");
  const cPtsAl = cumAl.map((v, i) => `${cxOf(i).toFixed(1)},${cyOf(v).toFixed(1)}`).join(" ");

  cumBox.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${cW} ${cH}" preserveAspectRatio="none">
    ${cGrid}
    <polyline fill="none" stroke="#4f46e5" stroke-width="1.5" points="${cPtsAl}"/>
    <polyline fill="none" stroke="#009bb0" stroke-width="1.7" points="${cPtsSx}"/>
  </svg>`;

  const bW = Math.max(300, barBox.clientWidth || 450);
  const bH = barBox.clientHeight || 155;
  const bAll = trades.flatMap(t => [t.pct, t.quantPct, 0]);
  const bMin = Math.min(...bAll) * 1.12;
  const bMax = Math.max(...bAll) * 1.12;
  const byOf = v => pT + ((bMax - v) / Math.max(0.01, bMax - bMin)) * ph;
  const y0 = byOf(0);

  let bGrid = `<line x1="${pL}" y1="${y0.toFixed(1)}" x2="${pL + pw}" y2="${y0.toFixed(1)}" stroke="#cbd5e1" stroke-width="1"/>`;
  [bMin, bMax].forEach(v => {
    const y = byOf(v);
    bGrid += `<text x="${pL - 5}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="#94a3b8">${Math.round(v)}%</text>`;
  });

  const slotW = pw / trades.length;
  const barW = Math.max(2, Math.min(14, slotW * 0.36));
  let bars = "";
  trades.forEach((t, i) => {
    const centerX = pL + (i + 0.5) * slotW;
    const ySx = t.pct >= 0 ? byOf(t.pct) : y0;
    const hSx = Math.max(1, Math.abs(byOf(t.pct) - y0));
    const colSx = t.pct >= 0 ? "#009bb0" : "#e0483e";
    bars += `<rect x="${(centerX - barW - 0.5).toFixed(1)}" y="${ySx.toFixed(1)}" width="${barW.toFixed(1)}" height="${hSx.toFixed(1)}" fill="${colSx}"/>`;

    const yAl = t.quantPct >= 0 ? byOf(t.quantPct) : y0;
    const hAl = Math.max(1, Math.abs(byOf(t.quantPct) - y0));
    const colAl = t.quantPct >= 0 ? "#4f46e5" : "#f43f5e";
    bars += `<rect x="${(centerX + 0.5).toFixed(1)}" y="${yAl.toFixed(1)}" width="${barW.toFixed(1)}" height="${hAl.toFixed(1)}" fill="${colAl}"/>`;

    if(trades.length <= 25 || i % Math.ceil(trades.length / 15) === 0){
      bars += `<text x="${centerX.toFixed(1)}" y="${bH - 6}" text-anchor="middle" font-size="9.5" fill="#64748b">${String(t.yr).slice(-2)}</text>`;
    }
  });

  barBox.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${bW} ${bH}" preserveAspectRatio="none">
    ${bGrid}
    ${bars}
  </svg>`;
}
