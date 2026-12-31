function buildSmoothPath(pts){
  if(!pts.length) return "";
  if(pts.length === 1) return "M" + pts[0][0].toFixed(1) + "," + pts[0][1].toFixed(1);
  let d = "M" + pts[0][0].toFixed(1) + "," + pts[0][1].toFixed(1);
  for(let i = 0; i < pts.length - 1; i++){
    const p0 = pts[i === 0 ? 0 : i - 1], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6, cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6, cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += " C" + cp1x.toFixed(1) + "," + cp1y.toFixed(1) + " " + cp2x.toFixed(1) + "," + cp2y.toFixed(1) + " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
  }
  return d;
}

function show4YCurveEnabled(){
  const chk = document.getElementById("chkShow4yCurve");
  return !!(chk && chk.checked === true);
}

function renderHighlightSegment(ptsSx, kA, kB, xOf, pad, ph){
  if(kB <= kA) return "";
  const sub = ptsSx.slice(kA, kB + 1);
  if(sub.length < 2) return "";
  const subLine = buildSmoothPath(sub);
  const subArea = subLine + " L" + sub[sub.length - 1][0].toFixed(1) + "," + (pad.t + ph) + " L" + sub[0][0].toFixed(1) + "," + (pad.t + ph) + " Z";
  return '<rect x="' + xOf(kA) + '" y="' + pad.t + '" width="' + (xOf(kB) - xOf(kA)) + '" height="' + ph + '" fill="rgba(0,155,176,.07)"/>' +
    '<path d="' + subArea + '" fill="rgba(0,155,176,.16)"/>' +
    '<path d="' + subLine + '" fill="none" stroke="#009bb0" stroke-width="2.2"/>';
}

function drawMain(sxArr, alArr, viewAnchor){
  const box = document.getElementById("mC"), tip = document.getElementById("tip");
  if(!box) return;
  const W = Math.max(280, box.clientWidth || 950);
  const isMob = W < 540;
  const H = isMob ? 290 : 330;
  const pad = isMob ? { l: 32, r: 8, t: 12, b: 30 } : { l: 42, r: 16, t: 16, b: 30 };
  const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
  const anchor = (viewAnchor !== undefined && viewAnchor !== null) ? viewAnchor : 0;
  const show4Y = show4YCurveEnabled();

  const combined = show4Y ? [...sxArr, ...alArr] : [...sxArr];
  let mn = Math.min(...combined), mx = Math.max(...combined);
  if(mx - mn < 0.5){ mx += 1; mn -= 1; }
  const mg = (mx - mn) * 0.08;
  mn -= mg; mx += mg;
  const xOf = i => pad.l + (i / 364) * pw;
  const yOf = v => pad.t + ph - ((v - mn) / (mx - mn)) * ph;

  let g = "", step = Math.max(1, Math.round((mx - mn) / 6));
  for(let v = Math.ceil(mn / step) * step; v <= mx; v += step){
    const y = yOf(v);
    g += '<line x1="' + pad.l + '" y1="' + y + '" x2="' + (W - pad.r) + '" y2="' + y + '" stroke="#eef2f6"/><text x="' + (pad.l - 5) + '" y="' + (y + 3.5) + '" text-anchor="end" fill="#94a3b8" font-size="' + (isMob ? "9.5" : "10") + '">' + v.toFixed(0) + '</text>';
  }

  let mTicks = '<line x1="' + pad.l + '" y1="' + (pad.t + ph) + '" x2="' + (W - pad.r) + '" y2="' + (pad.t + ph) + '" stroke="#cbd5e1" stroke-width="1"/>';
  const mFontSize = isMob ? "9.5" : "10.5";
  const mYPos = H - 9;
  for(let k = 0; k < 365; k++){
    const calDoy = (anchor + k) % 365;
    let rem = calDoy, mIdx = 0;
    while(mIdx < 11 && rem >= mDays[mIdx]){ rem -= mDays[mIdx]; mIdx++; }
    if(rem === 0 && k < 354){
      const x = xOf(Math.min(360, k + 14));
      mTicks += '<line x1="' + xOf(k).toFixed(1) + '" y1="' + (pad.t + ph) + '" x2="' + xOf(k).toFixed(1) + '" y2="' + (pad.t + ph + 4) + '" stroke="#cbd5e1"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + mYPos + '" text-anchor="middle" fill="#475569" font-weight="600" font-size="' + mFontSize + '">' + mNames[mIdx] + '</text>';
    }
  }

  const ptsSx = sxArr.map((v, i) => [xOf(i), yOf(v)]);
  const lineSx = buildSmoothPath(ptsSx);

  const kStart = (st.sDoy - anchor + 365) % 365;
  const kEnd   = (st.eDoy - anchor + 365) % 365;
  const winLen = (st.eDoy - st.sDoy + 365) % 365;
  const hasSelection = !st.noSelection && (st.sDoy !== st.eDoy) && (winLen > 0);

  const defsSvg = '<defs>' +
    '<linearGradient id="fullGradSx" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#009bb0" stop-opacity="0.22"/>' +
      '<stop offset="100%" stop-color="#009bb0" stop-opacity="0.03"/>' +
    '</linearGradient>' +
  '</defs>';

  let baseCurveSvg = "";
  let hi = "";

  if(!hasSelection){
    const fullAreaSx = lineSx + " L" + ptsSx[ptsSx.length - 1][0].toFixed(1) + "," + (pad.t + ph) + " L" + ptsSx[0][0].toFixed(1) + "," + (pad.t + ph) + " Z";
    baseCurveSvg = '<path d="' + fullAreaSx + '" fill="url(#fullGradSx)"/>' +
      '<path d="' + lineSx + '" fill="none" stroke="#009bb0" stroke-width="1.8"/>';
  } else {
    baseCurveSvg = '<path d="' + lineSx + '" fill="none" stroke="#8ad2dc" stroke-width="1.5"/>';
    const xS = xOf(kStart);
    const xE = xOf(kEnd);
    const handlesSvg =
      '<line x1="' + xS + '" y1="' + pad.t + '" x2="' + xS + '" y2="' + (pad.t + ph) + '" stroke="#009bb0" stroke-width="1.8"/>' +
      '<line x1="' + xE + '" y1="' + pad.t + '" x2="' + xE + '" y2="' + (pad.t + ph) + '" stroke="#009bb0" stroke-width="1.8"/>' +
      '<circle cx="' + xS + '" cy="' + (pad.t + 10) + '" r="6.5" fill="#009bb0" stroke="#fff" stroke-width="1.8"/>' +
      '<circle cx="' + xE + '" cy="' + (pad.t + ph - 10) + '" r="6.5" fill="#009bb0" stroke="#fff" stroke-width="1.8"/>';

    if(kEnd >= kStart){
      hi = renderHighlightSegment(ptsSx, kStart, kEnd, xOf, pad, ph) + handlesSvg;
    } else {
      hi = renderHighlightSegment(ptsSx, kStart, 364, xOf, pad, ph) +
        renderHighlightSegment(ptsSx, 0, kEnd, xOf, pad, ph) + handlesSvg;
    }
  }

  let alPathSvg = "";
  if(show4Y){
    const ptsAl = alArr.map((v, i) => [xOf(i), yOf(v)]);
    const lineAl = buildSmoothPath(ptsAl);
    alPathSvg = '<path d="' + lineAl + '" fill="none" stroke="#4f46e5" stroke-width="1.5" stroke-opacity="0.88"/>';
  }

  box.innerHTML = '<svg id="mSvg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' + defsSvg + g + mTicks +
    baseCurveSvg +
    alPathSvg +
    hi + '<line id="cL" x1="0" y1="' + pad.t + '" x2="0" y2="' + (pad.t + ph) + '" stroke="#64748b" stroke-dasharray="3,3" visibility="hidden"/></svg>';
  if(tip) box.appendChild(tip);

  const svg = document.getElementById("mSvg"), cL = document.getElementById("cL");

  function clientXToDoy(clientX){
    const r = svg.getBoundingClientRect();
    const mxP = clientX - r.left;
    const k = Math.max(0, Math.min(364, Math.round(((mxP - pad.l) / pw) * 364)));
    return { k, mxP, doy: (anchor + k) % 365 };
  }

  function showFloatingTip(k, mxP, labelText, isTouchLoupe){
    cL.setAttribute("x1", xOf(k)); cL.setAttribute("x2", xOf(k)); cL.setAttribute("visibility", "visible");
    if(!tip) return;
    tip.style.display = "block";
    if(isTouchLoupe){
      tip.style.left = Math.min(W - 185, Math.max(8, mxP - 85)) + "px";
      tip.style.top = "-14px";
      tip.style.fontSize = "12px";
      tip.style.padding = "5px 10px";
      tip.style.background = "#0f172a";
      tip.style.boxShadow = "0 4px 12px rgba(15,23,42,.35)";
    } else {
      tip.style.left = Math.min(W - 170, Math.max(8, mxP + 10)) + "px";
      tip.style.top = "12px";
      tip.style.fontSize = "10.5px";
      tip.style.padding = "4px 8px";
      tip.style.boxShadow = "none";
    }
    tip.textContent = labelText;
  }

  function assignOrderedWindow(doyA, doyB){
    if(doyB >= doyA){
      st.sDoy = doyA;
      st.eDoy = doyB;
    } else if((doyA - doyB) > 180){
      st.sDoy = doyA;
      st.eDoy = doyB;
    } else {
      st.sDoy = doyB;
      st.eDoy = doyA;
    }
  }

  svg.onmousedown = e => {
    if(typeof isChartAndYearsLocked === "function" && isChartAndYearsLocked()) return;
    const { mxP, doy } = clientXToDoy(e.clientX);
    st.drag = true;
    st.dragMoved = false;
    st.dragMode = "new";

    if(hasSelection){
      const dStartPx = Math.abs(mxP - xOf(kStart));
      const dEndPx   = Math.abs(mxP - xOf(kEnd));
      if(dStartPx <= 14 || dEndPx <= 14){
        st.dragMode = (dStartPx <= dEndPx) ? "moveStart" : "moveEnd";
        st.anc = (st.dragMode === "moveStart") ? st.eDoy : st.sDoy;
        return;
      }
    }
    st.anc = doy;
    st.sDoy = doy;
    st.eDoy = doy;
    st.noSelection = true;
    drawMain(sxArr, alArr, anchor);
  };

  svg.onmousemove = e => {
    const locked = (typeof isChartAndYearsLocked === "function" && isChartAndYearsLocked());
    const { k, mxP, doy: hoverDoy } = clientXToDoy(e.clientX);
    if(locked){
      svg.style.cursor = "default";
      showFloatingTip(k, mxP, doyToStr(hoverDoy) + " | SX: " + sxArr[k].toFixed(2) + (show4Y ? (" | 4Y: " + alArr[k].toFixed(2)) : ""), false);
      return;
    }
    if(!st.drag && hasSelection){
      const nearEdge = Math.abs(mxP - xOf(kStart)) <= 14 || Math.abs(mxP - xOf(kEnd)) <= 14;
      svg.style.cursor = nearEdge ? "ew-resize" : "crosshair";
    }
    showFloatingTip(k, mxP, doyToStr(hoverDoy) + " | SX: " + sxArr[k].toFixed(2) + (show4Y ? (" | 4Y: " + alArr[k].toFixed(2)) : ""), false);
    if(st.drag && hoverDoy !== st.anc){
      st.dragMoved = true;
      st.noSelection = false;
      if(st.dragMode === "moveStart"){
        st.sDoy = hoverDoy;
      } else if(st.dragMode === "moveEnd"){
        st.eDoy = hoverDoy;
      } else {
        assignOrderedWindow(st.anc, hoverDoy);
      }
      calc();
    }
  };
  svg.onmouseleave = () => { cL.setAttribute("visibility", "hidden"); if(tip) tip.style.display = "none"; };

  let tActive = false;
  let tMoved = false;
  let tMode = "new";
  let tStartX = 0;
  let tAnchorDoy = 0;

  svg.ontouchstart = e => {
    if(typeof isChartAndYearsLocked === "function" && isChartAndYearsLocked()) return;
    if(!e.touches || e.touches.length !== 1) return;
    const { k, mxP, doy } = clientXToDoy(e.touches[0].clientX);
    tActive = true;
    tMoved = false;
    tStartX = mxP;
    tMode = "new";
    tAnchorDoy = doy;

    if(hasSelection){
      const dStartPx = Math.abs(mxP - xOf(kStart));
      const dEndPx   = Math.abs(mxP - xOf(kEnd));
      if(dStartPx <= 28 || dEndPx <= 28){
        tMode = (dStartPx <= dEndPx) ? "moveStart" : "moveEnd";
        showFloatingTip(k, mxP, (tMode === "moveStart" ? "◀ Start: " : "End ▶: ") + doyToStr(doy), true);
      }
    } else {
      showFloatingTip(k, mxP, "Start: " + doyToStr(doy), true);
    }
  };

  svg.ontouchmove = e => {
    if(typeof isChartAndYearsLocked === "function" && isChartAndYearsLocked()) return;
    if(!tActive || !e.touches || e.touches.length !== 1) return;
    const { k, mxP, doy } = clientXToDoy(e.touches[0].clientX);
    if(Math.abs(mxP - tStartX) > 6) tMoved = true;
    if(!tMoved) return;

    if(e.cancelable) e.preventDefault();
    st.noSelection = false;

    if(tMode === "moveStart"){
      if(doy !== st.eDoy) st.sDoy = doy;
    } else if(tMode === "moveEnd"){
      if(doy !== st.sDoy) st.eDoy = doy;
    } else {
      assignOrderedWindow(tAnchorDoy, doy);
    }

    const dLen = ((st.eDoy - st.sDoy + 365) % 365) + 1;
    showFloatingTip(k, mxP, doyToStr(st.sDoy) + " – " + doyToStr(st.eDoy) + " (" + dLen + "d)", true);
    drawMain(sxArr, alArr, anchor);
  };

  svg.ontouchend = () => {
    cL.setAttribute("visibility", "hidden");
    if(tip) tip.style.display = "none";
    if(typeof isChartAndYearsLocked === "function" && isChartAndYearsLocked()){
      tActive = false;
      return;
    }
    if(!tActive) return;
    tActive = false;

    if(!tMoved){
      st.noSelection = true;
      st.sDoy = 0;
      st.eDoy = 364;
      calc();
    } else {
      if(st.sDoy === st.eDoy){
        st.noSelection = true;
        st.sDoy = 0;
        st.eDoy = 364;
      }
      calc();
    }
  };
}

window.onmouseup = () => {
  if(st.drag){
    st.drag = false;
    if((!st.dragMoved && st.dragMode === "new") || st.sDoy === st.eDoy){
      st.noSelection = true;
      st.sDoy = 0;
      st.eDoy = 364;
    }
    calc();
  }
};

function renderLabeledBarChart(container, items, decimals, clickableMonths){
  if(!container) return;
  const W = container.clientWidth || 450;
  const H = 165;
  const pad = { l: 38, r: 10, t: 18, b: 22 };
  const pw = W - pad.l - pad.r;
  const ph = H - pad.t - pad.b;

  const vals = items.map(it => it.val);
  const maxPos = Math.max(0.05, ...vals.filter(v => v > 0));
  const minNeg = Math.min(0, ...vals.filter(v => v < 0));
  const topVal = maxPos * 1.25;
  const botVal = minNeg < 0 ? minNeg * 1.32 : 0;
  const span = Math.max(0.05, topVal - botVal);

  const yOf = v => pad.t + ((topVal - v) / span) * ph;
  const zY = yOf(0);

  let gridSvg = '<line x1="' + pad.l + '" y1="' + zY.toFixed(1) + '" x2="' + (W - pad.r) + '" y2="' + zY.toFixed(1) + '" stroke="#cbd5e1" stroke-width="1"/>';
  const topTick = Number(maxPos.toFixed(decimals));
  if(topTick > 0){
    const yTop = yOf(topTick);
    gridSvg += '<line x1="' + pad.l + '" y1="' + yTop.toFixed(1) + '" x2="' + (W - pad.r) + '" y2="' + yTop.toFixed(1) + '" stroke="#eef2f6"/>' +
      '<text x="' + (pad.l - 5) + '" y="' + (yTop + 3).toFixed(1) + '" text-anchor="end" fill="#94a3b8" font-size="9">' + topTick.toFixed(decimals) + '%</text>';
  }
  gridSvg += '<text x="' + (pad.l - 5) + '" y="' + (zY + 3).toFixed(1) + '" text-anchor="end" fill="#94a3b8" font-size="9">0%</text>';

  const slotW = pw / items.length;
  const bw = Math.max(12, Math.min(54, slotW * 0.66));

  const barsSvg = items.map((it, i) => {
    const cx = pad.l + (i + 0.5) * slotW;
    const v = it.val;
    const isPos = v >= 0;
    const col = isPos ? "#2da6bc" : "#d94b43";
    const yVal = yOf(v);
    const yRect = isPos ? yVal : zY;
    const hRect = Math.max(1.5, Math.abs(yVal - zY));

    const pctTxt = (v > 0 ? "+" : "") + v.toFixed(decimals) + "%";
    const yTxt = isPos ? Math.max(11, yRect - 3) : Math.min(H - 18, zY + hRect + 10);
    const clickAttr = clickableMonths ? (' style="cursor:pointer" onclick="selectMonthFromOverview(' + it.mIdx + ')"') : "";

    return '<g' + clickAttr + '>' +
      '<rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + yRect.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hRect.toFixed(1) + '" fill="' + col + '" rx="1"/>' +
      '<text x="' + cx.toFixed(1) + '" y="' + yTxt.toFixed(1) + '" text-anchor="middle" fill="' + (isPos ? "#0e7490" : "#b91c1c") + '" font-size="' + (items.length > 8 ? "8.5" : "9.5") + '" font-weight="700">' + pctTxt + '</text>' +
      '<text x="' + cx.toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle" fill="#64748b" font-size="9.5">' + it.label + '</text>' +
    '</g>';
  }).join("");

  container.innerHTML = '<svg width="' + W + '" height="' + H + '">' + gridSvg + barsSvg + '</svg>';
}

function drawOverviewBars(stats){
  const cB = document.getElementById("cumC");
  const bB = document.getElementById("barC");
  if(!cB || !bB || !stats) return;

  const cTitle = cB.previousElementSibling;
  const bTitle = bB.previousElementSibling;
  if(cTitle) cTitle.textContent = "Average return by weekday (%)";
  if(bTitle) bTitle.textContent = "Average return by month (%)";

  renderLabeledBarChart(cB, stats.weekdays, 2, false);
  renderLabeledBarChart(bB, stats.months, 2, true);
}

function drawSub(trades){
  const cB = document.getElementById("cumC"), bB = document.getElementById("barC");
  if(!cB || !bB) return;
  const cTitle = cB.previousElementSibling;
  const bTitle = bB.previousElementSibling;
  if(cTitle) cTitle.textContent = "Cumulative profit";
  if(bTitle) bTitle.textContent = "Individual returns";

  const W = cB.clientWidth || 450, H = 165, pad = { l: 42, r: 14, t: 16, b: 22 }, pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
  if(!trades.length){ cB.innerHTML = ""; bB.innerHTML = ""; return; }
  const show4Y = show4YCurveEnabled();

  let baseSx = 100, baseAl = 100;
  const rawPtsSx = [{ v: 100, yr: String(trades[0].yr).slice(2), isStart: true }];
  const rawPtsAl = [{ v: 100 }];

  trades.forEach(t => {
    const vf = t.volFactor || 1;
    const path = (t.pathPcts && t.pathPcts.length >= 2) ? t.pathPcts : [0, t.pct];
    for(let j = 1; j < path.length; j++){
      const dayPct = path[j];
      rawPtsSx.push({
        v: baseSx * (1 + dayPct / 100),
        yr: j === 1 ? String(t.yr).slice(2) : null,
        isStart: j === 1
      });
      if(show4Y){
        rawPtsAl.push({
          v: baseAl * (1 + (dayPct * vf) / 100)
        });
      }
    }
    baseSx *= (1 + t.pct / 100);
    if(show4Y) baseAl *= (1 + (t.pct * vf) / 100);
  });

  const totalPts = Math.max(1, rawPtsSx.length - 1);
  const ptsSx = rawPtsSx.map((p, idx) => ({
    x: pad.l + (idx / totalPts) * pw,
    v: p.v,
    yr: p.yr,
    isStart: p.isStart
  }));
  const ptsAl = show4Y ? rawPtsAl.map((p, idx) => ({
    x: pad.l + (idx / totalPts) * pw,
    v: p.v
  })) : [];

  const allV = show4Y ? [...ptsSx.map(p => p.v), ...ptsAl.map(p => p.v)] : ptsSx.map(p => p.v);
  let mn = Math.min(...allV), mx = Math.max(...allV);
  if(mx - mn < 2){ mx += 2; mn -= 2; }
  const mg = (mx - mn) * 0.1;
  mn -= mg; mx += mg;
  const yC = v => pad.t + ph - ((v - mn) / (mx - mn)) * ph;
  let gC = "", stC = Math.max(1, Math.round((mx - mn) / 4));
  for(let v = Math.ceil(mn / stC) * stC; v <= mx; v += stC){
    gC += '<line x1="' + pad.l + '" y1="' + yC(v) + '" x2="' + (W - pad.r) + '" y2="' + yC(v) + '" stroke="#eef2f6"/><text x="' + (pad.l - 5) + '" y="' + (yC(v) + 3) + '" text-anchor="end" fill="#94a3b8" font-size="9.5">' + v.toFixed(0) + '</text>';
  }

  const zeroLineC = (mn < 100 && mx > 100)
    ? '<line x1="' + pad.l + '" y1="' + yC(100).toFixed(1) + '" x2="' + (W - pad.r) + '" y2="' + yC(100).toFixed(1) + '" stroke="#cbd5e1" stroke-dasharray="2,2"/>'
    : '';

  const yearMarkers = ptsSx.filter(p => p.yr);
  const stepLblC = Math.max(1, Math.ceil(yearMarkers.length / 10));
  const xLbl = yearMarkers.map((p, i) => i % stepLblC === 0
    ? '<text x="' + p.x.toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" fill="#64748b" font-size="9.5">' + p.yr + '</text>'
    : ''
  ).join("");

  const pStrSx = ptsSx.map(p => p.x.toFixed(1) + "," + yC(p.v).toFixed(1)).join(" ");
  let cumAlSvg = "";
  if(show4Y && ptsAl.length){
    const pStrAl = ptsAl.map(p => p.x.toFixed(1) + "," + yC(p.v).toFixed(1)).join(" ");
    cumAlSvg = '<polyline fill="none" stroke="#4f46e5" stroke-width="1.35" stroke-opacity="0.88" points="' + pStrAl + '"/>';
  }

  cB.innerHTML = '<svg width="' + W + '" height="' + H + '">' + gC + zeroLineC + xLbl +
    '<polyline fill="none" stroke="#009bb0" stroke-width="1.65" points="' + pStrSx + '"/>' +
    cumAlSvg + '</svg>';

  const bW = bB.clientWidth || W;
  const bPw = bW - pad.l - pad.r;
  const stepLblB = Math.max(1, Math.ceil(trades.length / 12));
  const rawMax = Math.max(2, ...trades.map(t => Math.abs(t.pct)));
  const niceStep = rawMax <= 10 ? 5 : (rawMax <= 20 ? 10 : (rawMax <= 50 ? 20 : Math.ceil(rawMax / 20) * 10));
  const bMax = Math.ceil(rawMax / niceStep) * niceStep;
  const yB = v => pad.t + ph - ((v + bMax) / (2 * bMax)) * ph;
  const zY = yB(0);

  let gB = "";
  for(let v = -bMax; v <= bMax; v += niceStep){
    const yPos = yB(v);
    gB += '<line x1="' + pad.l + '" y1="' + yPos.toFixed(1) + '" x2="' + (bW - pad.r) + '" y2="' + yPos.toFixed(1) + '" stroke="' + (v === 0 ? "#cbd5e1" : "#eef2f6") + '"/>' +
      '<text x="' + (pad.l - 6) + '" y="' + (yPos + 3.5).toFixed(1) + '" text-anchor="end" fill="#94a3b8" font-size="9.5">' + v + '</text>';
  }

  const slotW = bPw / trades.length;
  const bw = Math.max(6, Math.min(72, slotW * 0.72));
  const pctFontSize = trades.length > 26 ? "7.2" : (trades.length > 16 ? "8.2" : "9.2");
  const showAllPcts = slotW >= 22;

  const bars = trades.map((t, i) => {
    const cx = pad.l + (i + 0.5) * slotW;
    const isPos = t.pct >= 0;
    const yVal = yB(t.pct);
    const y0 = isPos ? yVal : zY;
    const h = Math.max(1.5, Math.abs(yVal - zY));
    const lbl = i % stepLblB === 0 ? '<text x="' + cx.toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle" fill="#64748b" font-size="9.5">' + String(t.yr).slice(2) + '</text>' : "";

    const pctTxt = (isPos ? "+" : "") + t.pct.toFixed(1) + "%";
    const yPct = isPos
      ? Math.max(11, y0 - 3)
      : Math.min(H - 16, zY + h + 9);
    const pctLbl = (showAllPcts || i % stepLblB === 0)
      ? '<text x="' + cx.toFixed(1) + '" y="' + yPct.toFixed(1) + '" text-anchor="middle" fill="' + (isPos ? "#0e7490" : "#b91c1c") + '" font-size="' + pctFontSize + '" font-weight="700">' + pctTxt + '</text>'
      : "";

    return '<rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + (isPos ? "#00a5bb" : "#e0483e") + '" rx="0.5"/>' + pctLbl + lbl;
  }).join("");
  bB.innerHTML = '<svg width="' + bW + '" height="' + H + '">' + gB + bars + '</svg>';
}

let _chartResizeTimer = null;
window.addEventListener("resize", function(){
  clearTimeout(_chartResizeTimer);
  _chartResizeTimer = setTimeout(function(){
    if(typeof calc === "function" && typeof st !== "undefined" && st.availYrs && st.availYrs.length){
      calc();
    }
  }, 120);
});
