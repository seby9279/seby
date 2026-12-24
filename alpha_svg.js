function acRenderTablesAndChart(ctx){
  const {arr, anc, sp, flg, fac, ew, td, v4, activeYrs, fi0, fp0, pts, p0p, hpst, pi0, pp0, autoVol, afac, evalPoint, whit, rodds, sma200, pastReal, pastProj, series} = ctx;
  const MSD = 86400000;

  document.getElementById("acChartTitle").textContent = "4-Year Cycle Projection — "+st.sym+" ("+v4+" cicluri active: "+activeYrs.join(", ")+")";
  document.getElementById("acMetaLbl").textContent = "Factor: "+fac.toFixed(2)+"x • "+(ew ? "QUANT 55% Recency" : "EQUAL 1:1");

  const horizons = [{d:7,l:"+1W"},{d:30,l:"+1M"},{d:61,l:"+2M"},{d:91,l:"+3M"},{d:122,l:"+4M"},{d:152,l:"+5M"},{d:182,l:"+6M"},{d:365,l:"+1Y"},{d:730,l:"+2Y"},{d:1095,l:"+3Y"},{d:1460,l:"+4Y"}];
  let hMain = "<thead><tr><th>Horizon</th><th>Target ("+fac.toFixed(2)+"x)</th><th>Avg Return</th><th>Time Match</th><th>Rec. Return</th><th>Hit Prob.</th><th>Real Odds</th></tr></thead><tbody>";
  let hSx   = "<thead><tr><th>Seasonax</th><th>Target (1.0x)</th><th>Avg Return</th><th>Rec. Return</th><th>Win Rate</th></tr></thead><tbody>";

  horizons.forEach(h=>{
    if(h.d > td) return;
    const res = evalPoint(fi0, fp0, anc + h.d*MSD, sp, fac, 0); if(!res) return;
    const pct = ((res.yg - sp)/sp)*100, hp = whit(0, h.d, pct), tok = sma200 === null ? true : ((pct >= 0) === (sp >= sma200)), ro = rodds(0, h.d, pct >= 0, hp, tok);
    let spc = null, em = true;
    if(hpst){
      const bend = evalPoint(pi0, pp0, pts + h.d*MSD, p0p, fac, 1);
      if(bend) em = (res.yg >= sp) === (afac(p0p, bend.rl, fac, autoVol) >= p0p);
      const stc = Math.max(1, Math.ceil(h.d/30)); let sd_ = 0, vp = 0, pg = sp, pbp = p0p;
      for(let k=stc; k<=h.d; k+=stc){
        const gkObj = evalPoint(fi0, fp0, anc+k*MSD, sp, fac, 0), bkObj = evalPoint(pi0, pp0, pts+k*MSD, p0p, fac, 1);
        if(gkObj && bkObj){ const bk = afac(p0p, bkObj.rl, fac, autoVol); if((gkObj.yg >= pg) === (bk >= pbp)) sd_++; vp++; pg = gkObj.yg; pbp = bk; }
      }
      if(vp > 0) spc = (sd_/vp)*100;
    }
    const rc = spc !== null ? acScoreCol(spc, em) : (pct >= 0 ? "#009bb0" : "#e0483e"), recRet = (spc !== null && hp !== null) ? pct*(hp/100)*(spc/100)*(em?1:0.5) : null;
    hMain += "<tr><td style='color:"+rc+";font-weight:700'>"+h.l+"</td><td style='color:"+rc+"'>"+res.yg.toFixed(2)+"</td><td style='color:"+rc+"'>"+fmtPct(pct)+"</td><td style='color:"+rc+"'>"+(spc!==null?spc.toFixed(0)+"%":"-")+"</td><td style='color:"+rc+"'>"+(recRet!==null?fmtPct(recRet):"-")+"</td><td style='color:#0284c7'>"+(hp!==null?hp.toFixed(0)+"%":"-")+"</td><td style='color:"+acScoreCol(ro,ro>=50)+";font-weight:700'>"+ro.toFixed(0)+"%</td></tr>";
    const sxPct = res.sxp ? ((res.sxp - sp)/sp)*100 : null, sxRec = (sxPct!==null && res.sxw!==null) ? sxPct*(res.sxw/100) : null, csxC = sxPct >= 0 ? "#009bb0" : "#e0483e";
    hSx += "<tr><td style='color:"+csxC+";font-weight:700'>"+h.l+"</td><td style='color:"+csxC+"'>"+(res.sxp?res.sxp.toFixed(2):"-")+"</td><td style='color:"+csxC+"'>"+(sxPct!==null?fmtPct(sxPct):"-")+"</td><td style='color:#d97706'>"+(sxRec!==null?fmtPct(sxRec):"-")+"</td><td style='color:"+(res.sxw>=65?"#009bb0":csxC)+"'>"+(res.sxw!==null?res.sxw.toFixed(0)+"%":"-")+"</td></tr>";
  });
  document.getElementById("acTblMain").innerHTML = hMain + "</tbody>";
  document.getElementById("acTblSx").innerHTML = hSx + "</tbody>";

  const ws = Date.parse(document.getElementById("acWinStart").value || "2027-03-01"), we = Date.parse(document.getElementById("acWinEnd").value || "2027-09-01");
  const dw1 = Math.max(1, Math.round((Math.min(ws,we) - anc)/MSD)), dw2 = Math.max(dw1+1, Math.round((Math.max(ws,we) - anc)/MSD));
  const w1Obj = evalPoint(fi0, fp0, anc + dw1*MSD, sp, fac, 0), w2Obj = evalPoint(fi0, fp0, anc + dw2*MSD, sp, fac, 0);
  const gwp = (w1Obj && w2Obj) ? ((w2Obj.yg - w1Obj.yg)/w1Obj.yg)*100 : null, whp = gwp !== null ? whit(dw1, dw2, gwp) : null;
  const wro = gwp !== null ? rodds(dw1, dw2, gwp>=0, whp, sma200===null?true:((gwp>=0)===(sp>=sma200))) : null;

  let sxsr = 0, sxw = 0, sxt = 0;
  for(let c=0; c<6; c++) if(flg[c] && fi0[c]>=0){
    const tsb = acSubYears(anc, (c+1)*4), isi = acFindIdx(arr, tsb+dw1*MSD), iei = acFindIdx(arr, tsb+dw2*MSD);
    if(acValid(arr, isi, tsb+dw1*MSD) && acValid(arr, iei, tsb+dw2*MSD) && iei > isi){ const ret = ((arr[iei].c - arr[isi].c)/arr[isi].c)*100; sxsr += ret; sxt++; if(ret > 0) sxw++; }
  }
  const sxa = sxt > 0 ? sxsr/sxt : null, sxwr = sxt > 0 ? (sxw/sxt)*100 : null, spd = dw2 - dw1;
  document.getElementById("acTblWin").innerHTML =
    "<thead><tr><th>Metric</th><th>Quant Proj.</th><th>Seasonax 1:1</th></tr></thead><tbody>"+
    "<tr><td>Duration</td><td style='color:#334155;font-weight:700'>"+(spd/30.4375).toFixed(1)+" Mos ("+spd+"d)</td><td>"+sxt+" Cycles</td></tr>"+
    "<tr><td>Projected Return</td><td style='color:"+(gwp>=0?"#009bb0":"#e0483e")+";font-weight:700'>"+(gwp!==null?fmtPct(gwp):"-")+"</td><td style='color:"+(sxa>=0?"#0284c7":"#e0483e")+"'>"+(sxa!==null?fmtPct(sxa):"-")+"</td></tr>"+
    "<tr><td>Hit / Win Prob.</td><td style='color:#0284c7'>"+(whp!==null?whp.toFixed(0)+"%":"-")+"</td><td style='color:#009bb0'>"+(sxwr!==null?sxwr.toFixed(0)+"%":"-")+"</td></tr>"+
    "<tr><td>Rec. Return</td><td style='color:#d97706'>"+(gwp!==null&&whp!==null?fmtPct(gwp*(whp/100)):"-")+"</td><td style='color:#d97706'>"+(sxa!==null&&sxwr!==null?fmtPct(sxa*(sxwr/100)):"-")+"</td></tr>"+
    "<tr><td>Real Odds</td><td style='color:"+acScoreCol(wro,wro>=50)+";font-weight:700'>"+(wro!==null?wro.toFixed(0)+"%":"-")+"</td><td style='color:#64748b'>WF+Dir+SMA200</td></tr></tbody>";

  drawAlphaChart(pastReal, pastProj, series, ws, we);
}

function drawAlphaChart(pastReal, pastProj, series, ws, we){
  const W = 1200, H = 340, pL = 54, pR = 20, pT = 18, pB = 28;
  const showPast = document.getElementById("acShowPast").checked && pastReal.length > 0;
  const showCld  = document.getElementById("acShowCld").checked, showMain = document.getElementById("acShowMain").checked;
  const showSx   = document.getElementById("acShowSx").checked, showMid  = document.getElementById("acShowMid").checked, showLog = document.getElementById("acShowLog").checked;
  const allTs = [...(showPast ? pastReal.map(p=>p.ts) : []), ...series.map(p=>p.ts)];
  const allVals = [...(showPast ? pastReal.map(p=>p.c) : []), ...(showPast ? pastProj.map(p=>p.c) : []), ...series.map(p=>p.yg), ...(showSx ? series.map(p=>p.sxp||p.yg) : []), ...(showCld ? series.map(p=>p.hi) : []), ...(showCld ? series.map(p=>p.lo) : [])];
  const minT = Math.min(...allTs), maxT = Math.max(...allTs), minV = Math.min(...allVals)*0.96, maxV = Math.max(...allVals)*1.04;
  const gx = t => pL + ((t - minT)/(maxT - minT || 1))*(W - pL - pR), gy = v => H - pB - ((v - minV)/(maxV - minV || 1))*(H - pT - pB);

  let svg = "";
  for(let i=0; i<=6; i++){ const v = minV + (i/6)*(maxV - minV), y = gy(v); svg += "<line x1='"+pL+"' y1='"+y+"' x2='"+(W-pR)+"' y2='"+y+"' stroke='#edf2f7'/><text x='"+(pL-6)+"' y='"+(y+3)+"' text-anchor='end' font-size='10' fill='#94a3b8'>"+v.toFixed(0)+"</text>"; }
  const startYr = new Date(minT).getUTCFullYear(), endYr = new Date(maxT).getUTCFullYear();
  for(let y=startYr; y<=endYr; y++){ const yt = Date.UTC(y, 0, 1); if(yt >= minT && yt <= maxT){ const x = gx(yt); svg += "<line x1='"+x+"' y1='"+pT+"' x2='"+x+"' y2='"+(H-pB)+"' stroke='#edf2f7' stroke-dasharray='3,3'/><text x='"+x+"' y='"+(H-8)+"' text-anchor='middle' font-size='10' fill='#64748b'>"+y+"</text>"; } }
  const wx1 = Math.max(pL, Math.min(W-pR, gx(Math.min(ws,we)))), wx2 = Math.max(pL, Math.min(W-pR, gx(Math.max(ws,we))));
  if(wx2 > wx1) svg += "<rect x='"+wx1+"' y='"+pT+"' width='"+(wx2-wx1)+"' height='"+(H-pT-pB)+"' fill='rgba(0,155,176,0.12)' stroke='rgba(0,155,176,0.45)' stroke-dasharray='4,4'/>";
  const mkPath = (pts, yFn) => pts.map((p,i)=>(i===0?"M ":"L ")+gx(p.ts).toFixed(1)+" "+gy(yFn(p)).toFixed(1)).join(" ");
  if(showPast){ svg += "<path d='"+mkPath(pastReal, p=>p.c)+"' fill='none' stroke='#334155' stroke-width='1.5'/><path d='"+mkPath(pastProj, p=>p.c)+"' fill='none' stroke='#6366f1' stroke-width='1.5' stroke-dasharray='4,3'/>"; }
  if(showCld && series.length > 1){ const up = series.map(p=>gx(p.ts).toFixed(1)+","+gy(p.hi).toFixed(1)).join(" "), dn = [...series].reverse().map(p=>gx(p.ts).toFixed(1)+","+gy(p.lo).toFixed(1)).join(" "); svg += "<polygon points='"+up+" "+dn+"' fill='rgba(0,155,176,0.10)' stroke='none'/>"; }
  if(showLog)  svg += "<path d='"+mkPath(series, p=>p.log)+"' fill='none' stroke='#6366f1' stroke-width='1.5'/>";
  if(showMid)  svg += "<path d='"+mkPath(series, p=>p.mid)+"' fill='none' stroke='#d97706' stroke-width='1.6' stroke-dasharray='5,4'/>";
  if(showSx)   svg += "<path d='"+mkPath(series, p=>p.sxp||p.yg)+"' fill='none' stroke='#0284c7' stroke-width='2'/>";
  if(showMain) svg += "<path d='"+mkPath(series, p=>p.yg)+"' fill='none' stroke='#009bb0' stroke-width='2.4'/>";
  svg += "<line x1='"+gx(series[0].ts)+"' y1='"+pT+"' x2='"+gx(series[0].ts)+"' y2='"+(H-pB)+"' stroke='#0f172a' stroke-width='1.5'/>";
  document.getElementById("acChartBox").innerHTML = "<svg viewBox='0 0 "+W+" "+H+"' preserveAspectRatio='none' style='width:100%;height:100%'>"+svg+"</svg>";
}
