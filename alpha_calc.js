const AC_WGT = [0.55, 0.30, 0.15, 0.08, 0.05, 0.03];

function acGetFlatSeries(){
  const pts = [];
  Object.keys(st.byYear).map(Number).sort((a,b)=>a-b).forEach(yr=>{
    st.byYear[yr].forEach(r=>{
      let d = r.doy, m = 0;
      while(m<11 && d>=mDays[m]){ d -= mDays[m]; m++; }
      pts.push({ts: Date.UTC(yr, m, d+1), c: r.c});
    });
  });
  return pts;
}

function acSubYears(ts, yrs){
  const dt = new Date(ts), y = dt.getUTCFullYear() - yrs, m = dt.getUTCMonth(), d = dt.getUTCDate();
  return Date.UTC(y, m, Math.min(d, new Date(Date.UTC(y, m+1, 0)).getUTCDate()));
}

function acFindIdx(arr, tgt){
  let lo = 0, hi = arr.length - 1;
  while(lo <= hi){ const mid = (lo + hi) >> 1; if(arr[mid].ts < tgt) lo = mid + 1; else hi = mid - 1; }
  return arr.length ? Math.min(lo, arr.length - 1) : -1;
}

function acValid(arr, i, tgt){ return i >= 0 && i < arr.length && Math.abs(arr[i].ts - tgt) <= 12 * 86400000 && arr[i].c > 0; }

function acScoreCol(p, ok){
  if(p==null || isNaN(p)) return "#64748b";
  if(!ok || p < 50) return "#e0483e";
  if(p < 65) return "#d97706";
  if(p < 80) return "#0284c7";
  return "#009bb0";
}

function runAlphaCycle(){
  const arr = acGetFlatSeries();
  if(arr.length < 300) return;

  const MSD = 86400000, anc = arr[arr.length - 1].ts, sp = arr[arr.length - 1].c;
  const flg = [1,2,3,4,5,6].map(i => document.getElementById("acC"+i).checked);
  const rm = document.getElementById("acRecency").value, autoVol = document.getElementById("acAutoVol").value === "on";
  const mfac = parseFloat(document.getElementById("acMfac").value) || 1.0, projYrs = parseInt(document.getElementById("acHorizon").value, 10) || 4;

  const fi0 = [-1,-1,-1,-1,-1,-1], fp0 = [null,null,null,null,null,null];
  let v4 = 0, activeYrs = [];
  for(let c=0; c<6; c++) if(flg[c]){
    const t0 = acSubYears(anc, (c+1)*4), i0 = acFindIdx(arr, t0);
    if(acValid(arr, i0, t0)){ v4++; fi0[c]=i0; fp0[c]=arr[i0].c; activeYrs.push(new Date(t0).getUTCFullYear()); }
  }
  if(!v4){ document.getElementById("acChartBox").innerHTML = "<div style='padding:40px;text-align:center;color:#e0483e'>Istoric insuficient (minim 4 ani necesari).</div>"; return; }

  let c1l = null, c1a = null, oma = 0, lrs = [null,null,null,null,null,null];
  for(let c=0; c<6; c++) if(flg[c] && fi0[c] >= 0){
    const p0 = fp0[c], ie = acFindIdx(arr, acSubYears(anc, c*4));
    if(p0 > 0 && ie > fi0[c] && ie < arr.length){
      let mp = p0; for(let k=fi0[c]; k<=ie; k++) mp = Math.max(mp, arr[k].c);
      const lr = Math.log(Math.max(1.02, mp/p0)); lrs[c] = lr;
      if(c===0){ c1l = lr; c1a = (mp-p0)/p0; } else oma = Math.max(oma, (mp-p0)/p0);
    }
  }
  const ew = rm === "auto" ? (oma > 5.0 || (c1a !== null && c1a > 0.05 && oma > c1a * 2.5)) : (rm === "on");
  let slr = 0, sw = 0;
  for(let c=1; c<6; c++) if(lrs[c] !== null){ const w = ew ? AC_WGT[c] : 1.0; slr += lrs[c]*w; sw += w; }
  const dv = (c1l === null || sw === 0 || slr === 0) ? 1.0 : Math.max(0.20, Math.min(2.50, c1l / (slr/sw)));
  const fac = autoVol ? dv * mfac : mfac, midFac = (fac + 1.0) / 2.0;
  const afac = (b, rl, f, u) => rl === null ? null : b * Math.exp(u ? rl*f : (rl >= 0 ? rl*f : rl * Math.max(0.75, f)));

  function evalPoint(i0a, p0a, tgt, base, f, cs){
    let slc = 0, wsum = 0, mn = null, mx = null, sar = 0, car = 0, war = 0;
    for(let c=cs; c<6; c++) if(flg[c] && i0a[c] >= 0){
      const tsb = acSubYears(tgt, (cs===0 ? c+1 : c)*4), i1 = acFindIdx(arr, tsb);
      if(acValid(arr, i1, tsb)){
        const p0 = p0a[c], p1 = arr[i1].c, rl = Math.log(p1/p0), w = ew ? AC_WGT[c-cs] : 1.0;
        slc += rl*w; wsum += w; const ar = (p1-p0)/p0; sar += ar; car++; if(ar > 0) war++;
        const cv = base * Math.exp(rl*f); mn = mn===null ? cv : Math.min(mn, cv); mx = mx===null ? cv : Math.max(mx, cv);
      }
    }
    if(wsum <= 0) return null;
    const arl = slc / wsum, pr = base * Math.exp(arl * f);
    return { yg: pr, rl: arl, lo: Math.min(mn, pr), hi: Math.max(mx, pr), sxp: car > 0 ? base * (1.0 + sar/car) : null, sxw: car > 0 ? (war/car)*100.0 : null };
  }

  const td = projYrs * 365, series = [{day:0, ts:anc, yg:sp, mid:sp, log:sp, lo:sp, hi:sp, sxp:sp, sxw:100}];
  for(let day=3; day<=td; day+=3){
    const ct = anc + day*MSD, res = evalPoint(fi0, fp0, ct, sp, fac, 0);
    if(res) series.push({ day, ts:ct, yg:res.yg, mid:afac(sp, res.rl, midFac, autoVol), log:afac(sp, res.rl, 1.0, true), lo:res.lo, hi:res.hi, sxp:res.sxp, sxw:res.sxw });
  }

  const pts = acSubYears(anc, 4), pi = acFindIdx(arr, pts), hpst = pi >= 0 && arr[pi].c > 0, p0p = hpst ? arr[pi].c : null;
  const pi0 = [-1,-1,-1,-1,-1,-1], pp0 = [null,null,null,null,null,null];
  if(hpst) for(let c=1; c<6; c++) if(flg[c]){ const tp = acSubYears(pts, c*4), ip = acFindIdx(arr, tp); if(acValid(arr, ip, tp)){ pi0[c]=ip; pp0[c]=arr[ip].c; } }

  const pastReal = [], pastProj = [];
  if(hpst) for(let k=pi; k<arr.length; k+=4){ pastReal.push({ts:arr[k].ts, c:arr[k].c}); const pr = evalPoint(pi0, pp0, arr[k].ts, p0p, fac, 1); pastProj.push({ts:arr[k].ts, c: k===pi ? p0p : (pr ? afac(p0p, pr.rl, fac, autoVol) : arr[k].c)}); }

  let sma200 = null;
  if(arr.length >= 200){ let s2 = 0; for(let k=arr.length-200; k<arr.length; k++) s2 += arr[k].c; sma200 = s2 / 200; }

  const whit = (ds, de, tp) => {
    let hc = 0, tc = 0, ib = tp >= 0, rp = Math.abs(tp);
    for(let c=0; c<6; c++) if(flg[c] && fi0[c] >= 0){
      const tsb = acSubYears(anc, (c+1)*4), isi = acFindIdx(arr, tsb + ds*MSD), iei = acFindIdx(arr, tsb + de*MSD);
      if(acValid(arr, isi, tsb+ds*MSD) && acValid(arr, iei, tsb+de*MSD) && iei > isi){
        const p0 = arr[isi].c; tc++; let ep = p0;
        for(let k=isi; k<=iei; k++) ep = ib ? Math.max(ep, arr[k].c) : Math.min(ep, arr[k].c);
        if(((ib ? ((ep-p0)/p0)*100 : ((p0-ep)/p0)*100) * Math.max(0.4, fac)) >= rp * 0.85) hc++;
      }
    }
    return tc > 0 ? (hc/tc)*100 : null;
  };

  const rodds = (ds, de, ib, hp, tok) => {
    let dhits = 0, dtot = 0;
    for(let c=0; c<6; c++) if(flg[c] && fi0[c] >= 0){
      const tsb = acSubYears(anc, (c+1)*4), isi = acFindIdx(arr, tsb+ds*MSD), iei = acFindIdx(arr, tsb+de*MSD);
      if(acValid(arr, isi, tsb+ds*MSD) && acValid(arr, iei, tsb+de*MSD) && iei > isi){ dtot++; if((arr[iei].c >= arr[isi].c) === ib) dhits++; }
    }
    const wdir = dtot > 0 ? (dhits/dtot)*100 : 50; let wfh = 0, wft = 0;
    if(hpst){
      const stw = Math.max(1, Math.ceil((de-ds)/20));
      for(let k=ds+stw; k<=de; k+=stw){
        const ic = acFindIdx(arr, pts+k*MSD), ip = acFindIdx(arr, pts+(k-stw)*MSD);
        if(acValid(arr, ic, pts+k*MSD) && acValid(arr, ip, pts+(k-stw)*MSD)){
          const p1 = evalPoint(pi0, pp0, pts+(k-stw)*MSD, p0p, fac, 1), p2 = evalPoint(pi0, pp0, pts+k*MSD, p0p, fac, 1);
          if(p1 && p2){ if((afac(p0p, p2.rl, fac, autoVol) >= afac(p0p, p1.rl, fac, autoVol)) === (arr[ic].c >= arr[ip].c)) wfh++; wft++; }
        }
      }
    }
    const wfa = wft > 0 ? (wfh/wft)*100 : wdir;
    return Math.max(5, Math.min(95, 0.40*wfa + 0.30*wdir + 0.20*(hp??wdir) + 0.10*(tok ? 100 : 30)));
  };

  acRenderTablesAndChart({arr, anc, sp, flg, fac, ew, td, v4, activeYrs, fi0, fp0, pts, p0p, hpst, pi0, pp0, autoVol, afac, evalPoint, whit, rodds, sma200, pastReal, pastProj, series});
}
