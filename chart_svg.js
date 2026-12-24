function drawMain(crv,acCrv,x1,x2,viewStartDoy){
  const el=document.getElementById("mC");if(!el)return;
  const W=el.clientWidth||960,H=330,pL=44,pR=16,pT=16,pB=26,gW=W-pL-pR,gH=H-pT-pB;
  const allPts=[...crv,...acCrv],mn=Math.min(...allPts)-1.5,mx=Math.max(...allPts)+1.5,rng=mx-mn||1;
  const xOf=d=>pL+(d/364)*gW,yOf=v=>pT+gH-((v-mn)/rng)*gH;

  let grid="",step=(mx-mn)>45?10:((mx-mn)>20?5:2.5);
  for(let v=Math.ceil(mn/step)*step;v<=mx;v+=step){
    const y=yOf(v);
    const isBase = Math.abs(v-100)<0.01;
    grid+=`<line x1="${pL}" y1="${y}" x2="${W-pR}" y2="${y}" stroke="${isBase?'#94a3b8':'#f1f5f9'}" stroke-dasharray="${isBase?'3,3':''}"/>`;
    grid+=`<text x="${pL-6}" y="${y+3}" text-anchor="end" fill="#94a3b8" font-size="10">${v.toFixed(0)}</text>`;
  }

  let mLbls="";
  for(let k=0;k<365;k++){
    const actualDoy = (viewStartDoy + k) % 365;
    const md = doyToMD(actualDoy);
    if(md.d === 15){
      const x = xOf(k);
      mLbls += `<text x="${x}" y="${H-6}" text-anchor="middle" fill="#64748b" font-size="10.5">${mNames[md.m]}</text>`;
    }
    if(md.d === 1 && k > 0){
      const x = xOf(k);
      mLbls += `<line x1="${x}" y1="${pT}" x2="${x}" y2="${H-pB}" stroke="#f8fafc"/>`;
    }
  }

  const sx1 = xOf(x1), sx2 = xOf(x2);
  const bg = `<rect x="${sx1}" y="${pT}" width="${Math.max(2,sx2-sx1)}" height="${gH}" fill="rgba(0,155,176,0.12)"/>` +
             `<line x1="${sx1}" y1="${pT}" x2="${sx1}" y2="${H-pB}" stroke="#0f172a" stroke-width="1.5"/>` +
             `<line x1="${sx2}" y1="${pT}" x2="${sx2}" y2="${H-pB}" stroke="#0f172a" stroke-width="1.5"/>`;

  const path = crv.map((v,i)=>(i===0?"M":"L")+xOf(i).toFixed(1)+","+yOf(v).toFixed(1)).join(" ");
  const acPath = acCrv.map((v,i)=>(i===0?"M":"L")+xOf(i).toFixed(1)+","+yOf(v).toFixed(1)).join(" ");

  const tip = el.querySelector(".tip");
  el.innerHTML = `<svg width="${W}" height="${H}">${grid}${bg}${mLbls}<path d="${path}" fill="none" stroke="#009bb0" stroke-width="2.1"/><path d="${acPath}" fill="none" stroke="#4f46e5" stroke-width="1.8" stroke-dasharray="4,2"/><line id="cL" x1="-10" y1="${pT}" x2="-10" y2="${H-pB}" stroke="#94a3b8" stroke-dasharray="3,3"/></svg>`;
  if(tip) el.appendChild(tip);

  const svg = el.querySelector("svg");
  svg.onmousedown = e => {
    const r = svg.getBoundingClientRect();
    const k = Math.max(0, Math.min(364, Math.round(((e.clientX - r.left - pL) / gW) * 364)));
    st.drag = true;
    st.anc = (viewStartDoy + k) % 365;
  };
  svg.onmousemove = e => {
    const r = svg.getBoundingClientRect(), mxX = e.clientX - r.left;
    const k = Math.max(0, Math.min(364, Math.round(((mxX - pL) / gW) * 364)));
    const actualDoy = (viewStartDoy + k) % 365;
    const cl = document.getElementById("cL");
    if(cl){ cl.setAttribute("x1", mxX); cl.setAttribute("x2", mxX); }
    const t = document.getElementById("tip");
    if(t){
      t.style.display = "block";
      t.style.left = Math.min(W - 185, Math.max(8, mxX + 10)) + "px";
      t.style.top = "18px";
      t.textContent = `${doyToStr(actualDoy)}: SX ${crv[k].toFixed(2)} | 4Y ${acCrv[k].toFixed(2)}`;
    }
    if(st.drag && actualDoy !== st.anc){
      st.sDoy = Math.min(st.anc, actualDoy);
      st.eDoy = Math.max(st.anc, actualDoy);
      calc();
    }
  };
  svg.onmouseleave = () => {
    const t = document.getElementById("tip");
    if(t) t.style.display = "none";
  };
}

window.addEventListener("mouseup", () => { st.drag = false; });

function drawSub(cum,acCum,rows){
  const cEl=document.getElementById("cumC");
  if(cEl&&cum.length>1){
    const cHdr = cEl.previousElementSibling;
    if(cHdr){
      cHdr.innerHTML = `Cumulative profit &nbsp;<span style="color:#009bb0;font-weight:800">●</span> vs <span style="color:#4f46e5;font-weight:800">●</span> <b style="color:#4f46e5">4Y Alpha</b>`;
    }
    const W=cEl.clientWidth||450,H=155,pL=38,pR=12,pT=12,pB=22,gW=W-pL-pR,gH=H-pT-pB;
    const both=[...cum,...(acCum||cum)],mn=Math.min(...both)-2,mx=Math.max(...both)+2,rng=mx-mn||1;
    const pts=cum.map((v,i)=>(i===0?"M":"L")+(pL+(i/(cum.length-1))*gW).toFixed(1)+","+(pT+gH-((v-mn)/rng)*gH).toFixed(1)).join(" ");
    const acPts=(acCum&&acCum.length===cum.length)?acCum.map((v,i)=>(i===0?"M":"L")+(pL+(i/(acCum.length-1))*gW).toFixed(1)+","+(pT+gH-((v-mn)/rng)*gH).toFixed(1)).join(" "):"";
    let yLbl="",stY=Math.max(10,Math.round((mx-mn)/4));
    for(let v=Math.ceil(mn/stY)*stY;v<=mx;v+=stY){
      const y=pT+gH-((v-mn)/rng)*gH;
      yLbl+=`<line x1="${pL}" y1="${y}" x2="${W-pR}" y2="${y}" stroke="#f1f5f9"/><text x="${pL-5}" y="${y+3}" text-anchor="end" fill="#94a3b8" font-size="9">${v.toFixed(0)}</text>`;
    }
    let xLbl="";const stepX=Math.max(1,Math.ceil(rows.length/8));
    rows.forEach((r,i)=>{
      if(i%stepX===0){
        const x=pL+((i+0.5)/rows.length)*gW;
        xLbl+=`<text x="${x}" y="${H-5}" text-anchor="middle" fill="#64748b" font-size="9">${String(r.yr).slice(-2)}</text>`;
      }
    });
    cEl.innerHTML=`<svg width="${W}" height="${H}">${yLbl}${xLbl}<path d="${pts}" fill="none" stroke="#009bb0" stroke-width="1.9"/>${acPts?`<path d="${acPts}" fill="none" stroke="#4f46e5" stroke-width="1.8"/>`:""}</svg>`;
  }

  const bEl=document.getElementById("barC");
  if(bEl&&rows.length){
    const bHdr = bEl.previousElementSibling;
    if(bHdr){
      bHdr.innerHTML = `Individual returns &nbsp;<span style="color:#009bb0;font-weight:800">■</span> vs <span style="color:#4f46e5;font-weight:800">■</span> <b style="color:#4f46e5">4Y Alpha</b>`;
    }
    const W=bEl.clientWidth||450,H=155,pL=38,pR=12,pT=18,pB=22,gW=W-pL-pR,gH=H-pT-pB;
    const allV=[...rows.map(r=>r.pct),...rows.map(r=>r.qPct)];
    const mx=Math.max(10,...allV)*1.15,mn=Math.min(0,...allV)*1.15,rng=mx-mn||1,zY=pT+gH-((0-mn)/rng)*gH;
    const grpW=gW/rows.length;
    const bw=Math.max(5,Math.min(26,grpW*0.36));
    const stepX=Math.max(1,Math.ceil(rows.length/10));
    let bars=`<line x1="${pL}" y1="${zY}" x2="${W-pR}" y2="${zY}" stroke="#cbd5e1"/>`;
    [mx/1.15,0,mn/1.15].forEach(v=>{
      if(v===0&&mn===0)return;
      const y=pT+gH-((v-mn)/rng)*gH;
      bars+=`<line x1="${pL}" y1="${y}" x2="${W-pR}" y2="${y}" stroke="#f1f5f9"/><text x="${pL-5}" y="${y+3}" text-anchor="end" fill="#94a3b8" font-size="9">${v.toFixed(0)}%</text>`;
    });
    rows.forEach((r,i)=>{
      const cx = pL + (i + 0.5) * grpW;
      // Bara 1: Seasonax (turcoaz / rosu)
      const x1 = cx - bw - 1;
      const y1 = r.pct>=0 ? pT+gH-((r.pct-mn)/rng)*gH : zY;
      const h1 = Math.max(2, Math.abs((r.pct/rng)*gH));
      const c1 = r.pct>=0 ? '#009bb0' : '#e0483e';
      bars+=`<rect x="${x1.toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${h1.toFixed(1)}" fill="${c1}" rx="1"><title>${r.yr} SX: ${fmtPct(r.pct)}</title></rect>`;

      // Bara 2: 4Y Alpha (mov)
      const x2 = cx + 1;
      const y2 = r.qPct>=0 ? pT+gH-((r.qPct-mn)/rng)*gH : zY;
      const h2 = Math.max(2, Math.abs((r.qPct/rng)*gH));
      const c2 = r.qPct>=0 ? '#4f46e5' : '#be123c';
      bars+=`<rect x="${x2.toFixed(1)}" y="${y2.toFixed(1)}" width="${bw.toFixed(1)}" height="${h2.toFixed(1)}" fill="${c2}" rx="1"><title>${r.yr} 4Y: ${fmtPct(r.qPct)}</title></rect>`;

      if(rows.length <= 12){
        const lY1 = r.pct>=0 ? Math.max(pT+8, y1-3) : Math.min(H-pB-2, y1+h1+8);
        const lY2 = r.qPct>=0 ? Math.max(pT+8, y2-3) : Math.min(H-pB-2, y2+h2+8);
        bars+=`<text x="${(x1+bw/2).toFixed(1)}" y="${lY1.toFixed(1)}" text-anchor="middle" fill="${c1}" font-weight="700" font-size="7.5">${fmtPct(r.pct)}</text>`;
        bars+=`<text x="${(x2+bw/2).toFixed(1)}" y="${lY2.toFixed(1)}" text-anchor="middle" fill="${c2}" font-weight="700" font-size="7.5">${fmtPct(r.qPct)}</text>`;
      }
      if(i%stepX===0)bars+=`<text x="${cx.toFixed(1)}" y="${H-5}" text-anchor="middle" fill="#475569" font-size="9">${String(r.yr).slice(-2)}</text>`;
    });
    bEl.innerHTML=`<svg width="${W}" height="${H}">${bars}</svg>`;
  }
}

window.addEventListener("resize", () => { if(st.availYrs && st.availYrs.length) calc(); });
