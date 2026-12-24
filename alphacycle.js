const AC_WGT = [0.55, 0.30, 0.15, 0.08, 0.05, 0.03];

function acBuildHTML(){
  const el = document.getElementById("alphaView");
  if(!el || el.dataset.ready) return;
  el.dataset.ready = "1";
  el.innerHTML = `
  <div style="background:linear-gradient(90deg,#0a0e14,#131b26);color:#fff;padding:14px 20px;border-bottom:1px solid #2a2e39;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
    <div><h2 style="font-size:18px;font-weight:700;color:#00E676">AlphaCycle 4Y PRO <span style="color:#00E5FF;font-size:12px;font-weight:600">• 4-Year Cycle &amp; Seasonax 1:1 Engine</span></h2>
    <p style="font-size:11.5px;color:#94a3b8">Proiecție multi-ciclu (4Y–24Y), Auto-Volatility, Recency Quant, Time Match, Hit Prob. &amp; Real Odds pe date reale.</p></div>
    <div style="display:flex;gap:8px;align-items:center">
      <span style="color:#94a3b8;font-size:11px">Simbol activ:</span>
      <b id="acSymLbl" style="color:#00E5FF;font-size:14px">SPY</b>
      <button class="btn teal-solid" onclick="runAlphaCycle()">↻ Recalculează Proiecția</button>
    </div>
  </div>
  <div style="background:#fff;border-bottom:1px solid #dfe4ec;padding:10px 20px;display:grid;grid-template-columns:repeat(6,minmax(130px,1fr));gap:10px;align-items:end">
    <div class="sf-grp"><label>Horizon (Ani)</label><select id="acHorizon" onchange="runAlphaCycle()"><option value="1">1 Year</option><option value="2">2 Years</option><option value="3">3 Years</option><option value="4" selected>4 Years</option></select></div>
    <div class="sf-grp"><label>Recency Weighting</label><select id="acRecency" onchange="runAlphaCycle()"><option value="auto" selected>Auto (Quant)</option><option value="on">Always ON (55%)</option><option value="off">Always OFF (1:1)</option></select></div>
    <div class="sf-grp"><label>Auto Volatility</label><select id="acAutoVol" onchange="runAlphaCycle()"><option value="on" selected>ON (Decay / Scale)</option><option value="off">OFF (1.0x)</option></select></div>
    <div class="sf-grp"><label>Manual Factor</label><input type="number" id="acMfac" value="1.0" step="0.05" min="0.2" max="2.5" onchange="runAlphaCycle()"></div>
    <div class="sf-grp"><label>Future Window Start</label><input type="date" id="acWinStart" value="2027-03-01" onchange="runAlphaCycle()"></div>
    <div class="sf-grp"><label>Future Window End</label><input type="date" id="acWinEnd" value="2027-09-01" onchange="runAlphaCycle()"></div>
  </div>
  <div style="background:#f8fafc;border-bottom:1px solid #dfe4ec;padding:7px 20px;display:flex;gap:16px;flex-wrap:wrap;align-items:center;font-size:11.5px">
    <b>Cicluri active:</b>
    <label><input type="checkbox" id="acC1" checked onchange="runAlphaCycle()"> C1 (4Y)</label>
    <label><input type="checkbox" id="acC2" checked onchange="runAlphaCycle()"> C2 (8Y)</label>
    <label><input type="checkbox" id="acC3" checked onchange="runAlphaCycle()"> C3 (12Y)</label>
    <label><input type="checkbox" id="acC4" checked onchange="runAlphaCycle()"> C4 (16Y)</label>
    <label><input type="checkbox" id="acC5" checked onchange="runAlphaCycle()"> C5 (20Y)</label>
    <label><input type="checkbox" id="acC6" checked onchange="runAlphaCycle()"> C6 (24Y)</label>
    <span style="color:#cbd5e1">|</span>
    <b>Curbe:</b>
    <label style="color:#059669;font-weight:700"><input type="checkbox" id="acShowMain" checked onchange="runAlphaCycle()"> Main Curve</label>
    <label style="color:#0284c7;font-weight:700"><input type="checkbox" id="acShowSx" checked onchange="runAlphaCycle()"> Seasonax (1:1)</label>
    <label style="color:#d97706;font-weight:700"><input type="checkbox" id="acShowMid" onchange="runAlphaCycle()"> Mid</label>
    <label style="color:#2563eb;font-weight:700"><input type="checkbox" id="acShowLog" onchange="runAlphaCycle()"> Log 1.0x</label>
    <label style="color:#10b981;font-weight:700"><input type="checkbox" id="acShowCld" checked onchange="runAlphaCycle()"> Future Cloud</label>
    <label style="color:#4f46e5;font-weight:700"><input type="checkbox" id="acShowPast" checked onchange="runAlphaCycle()"> Past 4Y</label>
  </div>
  <div style="padding:12px 16px;max-width:1900px;margin:0 auto;display:flex;flex-direction:column;gap:12px">
    <div class="card" style="background:#0a0e14;border-color:#2a2e39;color:#e2e8f0">
      <div class="ch" style="color:#94a3b8"><span id="acChartTitle">AlphaCycle 4Y PRO Projection</span><span id="acMetaLbl" style="color:#FFD54F;font-weight:700"></span></div>
      <div id="acChartBox" style="width:100%;height:380px;position:relative"></div>
    </div>
    <div style="display:grid;grid-template-columns:1.35fr 1fr 0.9fr;gap:10px">
      <div class="card" style="background:#0a0e14;border-color:#2a2e39;color:#e2e8f0">
        <div class="ch" style="color:#00E676;font-weight:700">Targets Table (Main Quant Curve)</div>
        <div class="twrap" style="max-height:none"><table id="acTblMain" style="color:#e2e8f0"></table></div>
      </div>
      <div class="card" style="background:#0a0e14;border-color:#00E5FF;color:#e2e8f0">
        <div class="ch" style="color:#00E5FF;font-weight:700">Seasonax (1:1 Equal Arithmetic)</div>
        <div class="twrap" style="max-height:none"><table id="acTblSx" style="color:#e2e8f0"></table></div>
      </div>
      <div class="card" style="background:#0a0e14;border-color:#2a2e39;color:#e2e8f0">
        <div class="ch" style="color:#FFD54F;font-weight:700">Future Window Analysis</div>
        <div class="twrap" style="max-height:none"><table id="acTblWin" style="color:#e2e8f0"></table></div>
      </div>
    </div>
  </div>`;
}

function acGetFlatSeries(){
  const pts = [];
  Object.keys(st.byYear).map(Number).sort((a,b)=>a-b).forEach(yr=>{
    st.byYear[yr].forEach(r=>{
      let d = r.doy, m = 0;
      while(m<11 && d>=mDays[m]){ d -= mDays[m]; m++; }
      const ts = Date.UTC(yr, m, d+1);
      pts.push({ts, yr, m:m+1, d:d+1, c:r.c});
    });
  });
  return pts;
}

function acSubYears(ts, yrs){
  const dt = new Date(ts);
  const y = dt.getUTCFullYear() - yrs, m = dt.getUTCMonth(), d = dt.getUTCDate();
  const maxD = new Date(Date.UTC(y, m+1, 0)).getUTCDate();
  return Date.UTC(y, m, Math.min(d, maxD));
}

function acFindIdx(arr, tgt){
  let lo = 0, hi = arr.length - 1;
  while(lo <= hi){
    const mid = (lo + hi) >> 1;
    if(arr[mid].ts < tgt) lo = mid + 1; else hi = mid - 1;
  }
  return arr.length ? Math.min(lo, arr.length - 1) : -1;
}

function acValid(arr, i, tgt){
  return i >= 0 && i < arr.length && Math.abs(arr[i].ts - tgt) <= 12 * 86400000 && arr[i].c > 0;
}

function acScoreCol(p, ok){
  if(p==null || isNaN(p)) return "#94a3b8";
  if(!ok || p < 50) return "#FF5252";
  if(p < 60) return "#FF9100";
  if(p < 70) return "#FFD54F";
  if(p < 80) return "#AEEA00";
  if(p < 90) return "#00E676";
  return "#00E5FF";
}

function runAlphaCycle(){
  acBuildHTML();
  document.getElementById("acSymLbl").textContent = st.sym;
  const arr = acGetFlatSeries();
  if(arr.length < 300) return;

  const MSD = 86400000;
  const anc = arr[arr.length - 1].ts;
  const sp = arr[arr.length - 1].c;
  const flg = [1,2,3,4,5,6].map(i => document.getElementById("acC"+i).checked);
  const rm = document.getElementById("acRecency").value;
  const autoVol = document.getElementById("acAutoVol").value === "on";
  const mfac = parseFloat(document.getElementById("acMfac").value) || 1.0;
  const projYrs = parseInt(document.getElementById("acHorizon").value, 10) || 4;

  const fi0 = [-1,-1,-1,-1,-1,-1], fp0 = [null,null,null,null,null,null];
  let v4 = 0, activeYrs = [];
  for(let c=0; c<6; c++){
    if(flg[c]){
      const t0 = acSubYears(anc, (c+1)*4);
      const i0 = acFindIdx(arr, t0);
      if(acValid(arr, i0, t0)){
        v4++; fi0[c] = i0; fp0[c] = arr[i0].c;
        activeYrs.push(new Date(t0).getUTCFullYear());
      }
    }
  }
  if(!v4){
    document.getElementById("acChartBox").innerHTML = "<div style='padding:40px;text-align:center;color:#FF5252'>Istoric insuficient (minim 4 ani necesari pentru acest simbol).</div>";
    return;
  }

  // Auto-volatility & recency detection (acyc)
  let c1l = null, c1a = null, oma = 0, lrs = [null,null,null,null,null,null];
  for(let c=0; c<6; c++){
    if(flg[c] && fi0[c] >= 0){
      const p0 = fp0[c], ie = acFindIdx(arr, acSubYears(anc, c*4));
      if(p0 > 0 && ie > fi0[c] && ie < arr.length){
        let mp = p0;
        for(let k=fi0[c]; k<=ie; k++) mp = Math.max(mp, arr[k].c);
        const lr = Math.log(Math.max(1.02, mp/p0));
        lrs[c] = lr;
        if(c===0){ c1l = lr; c1a = (mp-p0)/p0; }
        else oma = Math.max(oma, (mp-p0)/p0);
      }
    }
  }
  const ew = rm === "auto" ? (oma > 5.0 || (c1a !== null && c1a > 0.05 && oma > c1a * 2.5)) : (rm === "on");
  let slr = 0, sw = 0;
  for(let c=1; c<6; c++){
    if(lrs[c] !== null){
      const w = ew ? AC_WGT[c] : 1.0;
      slr += lrs[c]*w; sw += w;
    }
  }
  const dv = (c1l === null || sw === 0 || slr === 0) ? 1.0 : Math.max(0.20, Math.min(2.50, c1l / (slr/sw)));
  const fac = autoVol ? dv * mfac : mfac;
  const midFac = (fac + 1.0) / 2.0;

  const afac = (b, rl, f, u) => rl === null ? null : b * Math.exp(u ? rl*f : (rl >= 0 ? rl*f : rl * Math.max(0.75, f)));

  function evalPoint(i0a, p0a, tgt, base, f, cs){
    let slc = 0, wsum = 0, mn = null, mx = null, sar = 0, car = 0, war = 0;
    for(let c=cs; c<6; c++){
      if(flg[c] && i0a[c] >= 0){
        const tsb = acSubYears(tgt, (cs===0 ? c+1 : c)*4);
        const i1 = acFindIdx(arr, tsb);
        if(acValid(arr, i1, tsb)){
          const p0 = p0a[c], p1 = arr[i1].c, rl = Math.log(p1/p0), w = ew ? AC_WGT[c-cs] : 1.0;
          slc += rl*w; wsum += w;
          const ar = (p1-p0)/p0;
          sar += ar; car++; if(ar > 0) war++;
          const cv = base * Math.exp(rl*f);
          mn = mn===null ? cv : Math.min(mn, cv);
          mx = mx===null ? cv : Math.max(mx, cv);
        }
      }
    }
    if(wsum <= 0) return null;
    const arl = slc / wsum;
    const pr = base * Math.exp(arl * f);
    return {
      yg: pr, rl: arl, lo: Math.min(mn, pr), hi: Math.max(mx, pr),
      sxp: car > 0 ? base * (1.0 + sar/car) : null,
      sxw: car > 0 ? (war/car)*100.0 : null
    };
  }

  const td = projYrs * 365;
  const step = 3;
  const series = [{day:0, ts:anc, yg:sp, mid:sp, log:sp, lo:sp, hi:sp, sxp:sp, sxw:100}];
  for(let day=step; day<=td; day+=step){
    const ct = anc + day*MSD;
    const res = evalPoint(fi0, fp0, ct, sp, fac, 0);
    if(res){
      series.push({
        day, ts:ct, yg:res.yg,
        mid:afac(sp, res.rl, midFac, autoVol),
        log:afac(sp, res.rl, 1.0, true),
        lo:res.lo, hi:res.hi, sxp:res.sxp, sxw:res.sxw
      });
    }
  }

  // Past 4Y context & backtest
  const pts = acSubYears(anc, 4);
  const pi = acFindIdx(arr, pts);
  const hpst = pi >= 0 && arr[pi].c > 0;
  const p0p = hpst ? arr[pi].c : null;
  const pi0 = [-1,-1,-1,-1,-1,-1], pp0 = [null,null,null,null,null,null];
  let pcnt = 0;
  if(hpst){
    for(let c=1; c<6; c++){
      if(flg[c]){
        const tp = acSubYears(pts, c*4), ip = acFindIdx(arr, tp);
        if(acValid(arr, ip, tp)){ pi0[c]=ip; pp0[c]=arr[ip].c; pcnt++; }
      }
    }
  }
  const pastReal = [], pastProj = [];
  if(hpst){
    for(let k=pi; k<arr.length; k+=4){
      pastReal.push({ts:arr[k].ts, c:arr[k].c});
      const pr = evalPoint(pi0, pp0, arr[k].ts, p0p, fac, 1);
      pastProj.push({ts:arr[k].ts, c: k===pi ? p0p : (pr ? afac(p0p, pr.rl, fac, autoVol) : arr[k].c)});
    }
  }

  // SMA200 trend filter
  let sma200 = null;
  if(arr.length >= 200){
    let s2 = 0; for(let k=arr.length-200; k<arr.length; k++) s2 += arr[k].c;
    sma200 = s2 / 200;
  }

  function whit(ds, de, tp){
    let hc = 0, tc = 0, ib = tp >= 0, rp = Math.abs(tp);
    for(let c=0; c<6; c++){
      if(flg[c] && fi0[c] >= 0){
        const tsb = acSubYears(anc, (c+1)*4), isi = acFindIdx(arr, tsb + ds*MSD), iei = acFindIdx(arr, tsb + de*MSD);
        if(acValid(arr, isi, tsb+ds*MSD) && acValid(arr, iei, tsb+de*MSD) && iei > isi){
          const p0 = arr[isi].c; tc++;
          let ep = p0;
          for(let k=isi; k<=iei; k++) ep = ib ? Math.max(ep, arr[k].c) : Math.min(ep, arr[k].c);
          const exc = (ib ? ((ep-p0)/p0)*100 : ((p0-ep)/p0)*100) * Math.max(0.4, fac);
          if(exc >= rp * 0.85) hc++;
        }
      }
    }
    return tc > 0 ? (hc/tc)*100 : null;
  }

  function rodds(ds, de, ib, hp, tok){
    let dhits = 0, dtot = 0;
    for(let c=0; c<6; c++){
      if(flg[c] && fi0[c] >= 0){
        const tsb = acSubYears(anc, (c+1)*4), isi = acFindIdx(arr, tsb+ds*MSD), iei = acFindIdx(arr, tsb+de*MSD);
        if(acValid(arr, isi, tsb+ds*MSD) && acValid(arr, iei, tsb+de*MSD) && iei > isi){
          dtot++; if((arr[iei].c >= arr[isi].c) === ib) dhits++;
        }
      }
    }
    const wdir = dtot > 0 ? (dhits/dtot)*100 : 50;
    let wfh = 0, wft = 0;
    if(hpst){
      const stw = Math.max(1, Math.ceil((de-ds)/20));
      for(let k=ds+stw; k<=de; k+=stw){
        const ic = acFindIdx(arr, pts+k*MSD), ip = acFindIdx(arr, pts+(k-stw)*MSD);
        if(acValid(arr, ic, pts+k*MSD) && acValid(arr, ip, pts+(k-stw)*MSD)){
          const p1 = evalPoint(pi0, pp0, pts+(k-stw)*MSD, p0p, fac, 1);
          const p2 = evalPoint(pi0, pp0, pts+k*MSD, p0p, fac, 1);
          if(p1 && p2){
            const b1 = afac(p0p, p1.rl, fac, autoVol), b2 = afac(p0p, p2.rl, fac, autoVol);
            if((b2 >= b1) === (arr[ic].c >= arr[ip].c)) wfh++;
            wft++;
          }
        }
      }
    }
    const wfa = wft > 0 ? (wfh/wft)*100 : wdir;
    return Math.max(5, Math.min(95, 0.40*wfa + 0.30*wdir + 0.20*(hp??wdir) + 0.10*(tok ? 100 : 30)));
  }

  document.getElementById("acChartTitle").textContent = "AlphaCycle 4Y PRO — "+st.sym+" ("+v4+" cicluri active: "+activeYrs.join(", ")+")";
  document.getElementById("acMetaLbl").textContent = "Factor: "+fac.toFixed(2)+"x • "+(ew ? "QUANT 55% Recency" : "EQUAL 1:1");

  // Populate Horizons Tables (+1W -> +4Y)
  const horizons = [{d:7,l:"+1W"},{d:30,l:"+1M"},{d:61,l:"+2M"},{d:91,l:"+3M"},{d:122,l:"+4M"},{d:152,l:"+5M"},{d:182,l:"+6M"},{d:365,l:"+1Y"},{d:730,l:"+2Y"},{d:1095,l:"+3Y"},{d:1460,l:"+4Y"}];
  let hMain = "<thead><tr style='background:#131b26;color:#94a3b8'><th>Horizon</th><th>Target ("+fac.toFixed(2)+"x)</th><th>Avg Return</th><th>Time Match</th><th>Rec. Return</th><th>Hit Prob.</th><th>Real Odds</th></tr></thead><tbody>";
  let hSx   = "<thead><tr style='background:#131b26;color:#00E5FF'><th>Seasonax</th><th>Target (1.0x)</th><th>Avg Return</th><th>Rec. Return</th><th>Win Rate</th></tr></thead><tbody>";

  horizons.forEach(h=>{
    if(h.d > td) return;
    const res = evalPoint(fi0, fp0, anc + h.d*MSD, sp, fac, 0);
    if(!res) return;
    const pct = ((res.yg - sp)/sp)*100;
    const hp = whit(0, h.d, pct);
    const tok = sma200 === null ? true : ((pct >= 0) === (sp >= sma200));
    const ro = rodds(0, h.d, pct >= 0, hp, tok);
    let spc = null, em = true;
    if(hpst){
      const bend = evalPoint(pi0, pp0, pts + h.d*MSD, p0p, fac, 1);
      if(bend){
        const bVal = afac(p0p, bend.rl, fac, autoVol);
        em = (res.yg >= sp) === (bVal >= p0p);
      }
      const stc = Math.max(1, Math.ceil(h.d/30));
      let sd_ = 0, vp = 0, pg = sp, pbp = p0p;
      for(let k=stc; k<=h.d; k+=stc){
        const gkObj = evalPoint(fi0, fp0, anc+k*MSD, sp, fac, 0);
        const bkObj = evalPoint(pi0, pp0, pts+k*MSD, p0p, fac, 1);
        if(gkObj && bkObj){
          const bk = afac(p0p, bkObj.rl, fac, autoVol);
          if((gkObj.yg >= pg) === (bk >= pbp)) sd_++;
          vp++; pg = gkObj.yg; pbp = bk;
        }
      }
      if(vp > 0) spc = (sd_/vp)*100;
    }
    const rc = spc !== null ? acScoreCol(spc, em) : (pct >= 0 ? "#00E676" : "#FF5252");
    const recRet = (spc !== null && hp !== null) ? pct*(hp/100)*(spc/100)*(em?1:0.5) : null;
    hMain += "<tr style='border-bottom:1px solid #1e293b'><td style='color:"+rc+";font-weight:700'>"+h.l+"</td><td style='color:"+rc+"'>"+res.yg.toFixed(2)+"</td><td style='color:"+rc+"'>"+fmtPct(pct)+"</td><td style='color:"+rc+"'>"+(spc!==null?spc.toFixed(0)+"%":"-")+"</td><td style='color:"+rc+"'>"+(recRet!==null?fmtPct(recRet):"-")+"</td><td style='color:#00E5FF'>"+(hp!==null?hp.toFixed(0)+"%":"-")+"</td><td style='color:"+acScoreCol(ro,ro>=50)+";font-weight:700'>"+ro.toFixed(0)+"%</td></tr>";

    const sxPct = res.sxp ? ((res.sxp - sp)/sp)*100 : null;
    const sxRec = (sxPct!==null && res.sxw!==null) ? sxPct*(res.sxw/100) : null;
    const csxC = sxPct >= 0 ? "#00E5FF" : "#FF5252";
    hSx += "<tr style='border-bottom:1px solid #1e293b'><td style='color:"+csxC+";font-weight:700'>"+h.l+"</td><td style='color:"+csxC+"'>"+(res.sxp?res.sxp.toFixed(2):"-")+"</td><td style='color:"+csxC+"'>"+(sxPct!==null?fmtPct(sxPct):"-")+"</td><td style='color:#FFD54F'>"+(sxRec!==null?fmtPct(sxRec):"-")+"</td><td style='color:"+(res.sxw>=65?"#00E676":csxC)+"'>"+(res.sxw!==null?res.sxw.toFixed(0)+"%":"-")+"</td></tr>";
  });
  document.getElementById("acTblMain").innerHTML = hMain + "</tbody>";
  document.getElementById("acTblSx").innerHTML = hSx + "</tbody>";

  // Future Window Analysis Table
  const ws = Date.parse(document.getElementById("acWinStart").value || "2027-03-01");
  const we = Date.parse(document.getElementById("acWinEnd").value || "2027-09-01");
  const dw1 = Math.max(1, Math.round((Math.min(ws,we) - anc)/MSD));
  const dw2 = Math.max(dw1+1, Math.round((Math.max(ws,we) - anc)/MSD));
  const w1Obj = evalPoint(fi0, fp0, anc + dw1*MSD, sp, fac, 0);
  const w2Obj = evalPoint(fi0, fp0, anc + dw2*MSD, sp, fac, 0);
  const gwp = (w1Obj && w2Obj) ? ((w2Obj.yg - w1Obj.yg)/w1Obj.yg)*100 : null;
  const whp = gwp !== null ? whit(dw1, dw2, gwp) : null;
  const wro = gwp !== null ? rodds(dw1, dw2, gwp>=0, whp, sma200===null?true:((gwp>=0)===(sp>=sma200))) : null;

  // Seasonax 1:1 window stats
  let sxsr = 0, sxw = 0, sxt = 0;
  for(let c=0; c<6; c++){
    if(flg[c] && fi0[c]>=0){
      const tsb = acSubYears(anc, (c+1)*4), isi = acFindIdx(arr, tsb+dw1*MSD), iei = acFindIdx(arr, tsb+dw2*MSD);
      if(acValid(arr, isi, tsb+dw1*MSD) && acValid(arr, iei, tsb+dw2*MSD) && iei > isi){
        const ret = ((arr[iei].c - arr[isi].c)/arr[isi].c)*100;
        sxsr += ret; sxt++; if(ret > 0) sxw++;
      }
    }
  }
  const sxa = sxt > 0 ? sxsr/sxt : null, sxwr = sxt > 0 ? (sxw/sxt)*100 : null;
  const spd = dw2 - dw1;
  document.getElementById("acTblWin").innerHTML =
    "<thead><tr style='background:#131b26;color:#00E5FF'><th>Metric</th><th>Main Proj.</th><th>Seasonax 1:1</th></tr></thead><tbody>"+
    "<tr><td>Duration</td><td style='color:#FFD54F'>"+(spd/30.4375).toFixed(1)+" Mos ("+spd+"d)</td><td>"+sxt+" Cycles</td></tr>"+
    "<tr><td>Projected Return</td><td style='color:"+(gwp>=0?"#00E676":"#FF5252")+";font-weight:700'>"+(gwp!==null?fmtPct(gwp):"-")+"</td><td style='color:"+(sxa>=0?"#00E5FF":"#FF5252")+"'>"+(sxa!==null?fmtPct(sxa):"-")+"</td></tr>"+
    "<tr><td>Hit / Win Prob.</td><td style='color:#00E5FF'>"+(whp!==null?whp.toFixed(0)+"%":"-")+"</td><td style='color:#00E676'>"+(sxwr!==null?sxwr.toFixed(0)+"%":"-")+"</td></tr>"+
    "<tr><td>Rec. Return</td><td style='color:#FFD54F'>"+(gwp!==null&&whp!==null?fmtPct(gwp*(whp/100)):"-")+"</td><td style='color:#FFD54F'>"+(sxa!==null&&sxwr!==null?fmtPct(sxa*(sxwr/100)):"-")+"</td></tr>"+
    "<tr><td>Real Odds</td><td style='color:"+acScoreCol(wro,wro>=50)+";font-weight:700'>"+(wro!==null?wro.toFixed(0)+"%":"-")+"</td><td style='color:#94a3b8'>WF+Dir+SMA200</td></tr></tbody>";

  drawAlphaChart(pastReal, pastProj, series, ws, we);
}

function drawAlphaChart(pastReal, pastProj, series, ws, we){
  const W = 1200, H = 370, pL = 54, pR = 20, pT = 18, pB = 28;
  const showPast = document.getElementById("acShowPast").checked && pastReal.length > 0;
  const showCld  = document.getElementById("acShowCld").checked;
  const showMain = document.getElementById("acShowMain").checked;
  const showSx   = document.getElementById("acShowSx").checked;
  const showMid  = document.getElementById("acShowMid").checked;
  const showLog  = document.getElementById("acShowLog").checked;

  const allTs = [...(showPast ? pastReal.map(p=>p.ts) : []), ...series.map(p=>p.ts)];
  const allVals = [
    ...(showPast ? pastReal.map(p=>p.c) : []),
    ...(showPast ? pastProj.map(p=>p.c) : []),
    ...series.map(p=>p.yg),
    ...(showSx ? series.map(p=>p.sxp||p.yg) : []),
    ...(showCld ? series.map(p=>p.hi) : []),
    ...(showCld ? series.map(p=>p.lo) : [])
  ];
  const minT = Math.min(...allTs), maxT = Math.max(...allTs);
  const minV = Math.min(...allVals)*0.96, maxV = Math.max(...allVals)*1.04;
  const gx = t => pL + ((t - minT)/(maxT - minT || 1))*(W - pL - pR);
  const gy = v => H - pB - ((v - minV)/(maxV - minV || 1))*(H - pT - pB);

  let svg = "";
  for(let i=0; i<=6; i++){
    const v = minV + (i/6)*(maxV - minV), y = gy(v);
    svg += "<line x1='"+pL+"' y1='"+y+"' x2='"+(W-pR)+"' y2='"+y+"' stroke='#1e293b'/>";
    svg += "<text x='"+(pL-6)+"' y='"+(y+3)+"' text-anchor='end' font-size='10' fill='#64748b'>"+v.toFixed(0)+"</text>";
  }
  const startYr = new Date(minT).getUTCFullYear(), endYr = new Date(maxT).getUTCFullYear();
  for(let y=startYr; y<=endYr; y++){
    const yt = Date.UTC(y, 0, 1);
    if(yt >= minT && yt <= maxT){
      const x = gx(yt);
      svg += "<line x1='"+x+"' y1='"+pT+"' x2='"+x+"' y2='"+(H-pB)+"' stroke='#1e293b' stroke-dasharray='3,3'/>";
      svg += "<text x='"+x+"' y='"+(H-8)+"' text-anchor='middle' font-size='10' fill='#94a3b8'>"+y+"</text>";
    }
  }

  // Future Window Highlight Box
  const wx1 = Math.max(pL, Math.min(W-pR, gx(Math.min(ws,we)))), wx2 = Math.max(pL, Math.min(W-pR, gx(Math.max(ws,we))));
  if(wx2 > wx1){
    svg += "<rect x='"+wx1+"' y='"+pT+"' width='"+(wx2-wx1)+"' height='"+(H-pT-pB)+"' fill='rgba(0,229,255,0.08)' stroke='rgba(0,229,255,0.35)' stroke-dasharray='4,4'/>";
  }

  const mkPath = (pts, yFn) => pts.map((p,i)=>(i===0?"M ":"L ")+gx(p.ts).toFixed(1)+" "+gy(yFn(p)).toFixed(1)).join(" ");

  if(showPast){
    svg += "<path d='"+mkPath(pastReal, p=>p.c)+"' fill='none' stroke='#e2e8f0' stroke-width='1.5'/>";
    svg += "<path d='"+mkPath(pastProj, p=>p.c)+"' fill='none' stroke='#2979FF' stroke-width='1.5' stroke-dasharray='4,3'/>";
  }
  if(showCld && series.length > 1){
    const up = series.map(p=>gx(p.ts).toFixed(1)+","+gy(p.hi).toFixed(1)).join(" ");
    const dn = [...series].reverse().map(p=>gx(p.ts).toFixed(1)+","+gy(p.lo).toFixed(1)).join(" ");
    svg += "<polygon points='"+up+" "+dn+"' fill='rgba(0,230,118,0.13)' stroke='none'/>";
  }
  if(showLog)  svg += "<path d='"+mkPath(series, p=>p.log)+"' fill='none' stroke='#00B0FF' stroke-width='1.6'/>";
  if(showMid)  svg += "<path d='"+mkPath(series, p=>p.mid)+"' fill='none' stroke='#FF9100' stroke-width='1.6' stroke-dasharray='5,4'/>";
  if(showSx)   svg += "<path d='"+mkPath(series, p=>p.sxp||p.yg)+"' fill='none' stroke='#00E5FF' stroke-width='2'/>";
  if(showMain) svg += "<path d='"+mkPath(series, p=>p.yg)+"' fill='none' stroke='#00E676' stroke-width='2.4'/>";

  // Anchor vertical line (NOW)
  const xNow = gx(series[0].ts);
  svg += "<line x1='"+xNow+"' y1='"+pT+"' x2='"+xNow+"' y2='"+(H-pB)+"' stroke='#FFD54F' stroke-width='1.5'/>";

  document.getElementById("acChartBox").innerHTML = "<svg viewBox='0 0 "+W+" "+H+"' preserveAspectRatio='none' style='width:100%;height:100%'>"+svg+"</svg>";
}
