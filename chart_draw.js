function buildSmoothPath(pts){
  if(!pts.length)return "";if(pts.length===1)return "M"+pts[0][0].toFixed(1)+","+pts[0][1].toFixed(1);
  let d="M"+pts[0][0].toFixed(1)+","+pts[0][1].toFixed(1);
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i===0?0:i-1],p1=pts[i],p2=pts[i+1],p3=pts[i+2<pts.length?i+2:i+1];
    const cp1x=p1[0]+(p2[0]-p0[0])/6,cp1y=p1[1]+(p2[1]-p0[1])/6;
    const cp2x=p2[0]-(p3[0]-p1[0])/6,cp2y=p2[1]-(p3[1]-p1[1])/6;
    d+=" C"+cp1x.toFixed(1)+","+cp1y.toFixed(1)+" "+cp2x.toFixed(1)+","+cp2y.toFixed(1)+" "+p2[0].toFixed(1)+","+p2[1].toFixed(1);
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
  const box=document.getElementById("mC"),tip=document.getElementById("tip");
  if(!box) return;
  const W=box.clientWidth||950;
  const isMob = W < 540;
  const H = isMob ? 300 : 330;
  const pad = isMob ? {l:34,r:10,t:12,b:24} : {l:42,r:16,t:16,b:28};
  const pw=W-pad.l-pad.r,ph=H-pad.t-pad.b;
  const anchor = (viewAnchor !== undefined && viewAnchor !== null) ? viewAnchor : 0;
  const show4Y = show4YCurveEnabled();

  const combined = show4Y ? [...sxArr, ...alArr] : [...sxArr];
  let mn=Math.min(...combined),mx=Math.max(...combined);
  if(mx-mn<0.5){mx+=1;mn-=1}const mg=(mx-mn)*.08;mn-=mg;mx+=mg;
  const xOf=i=>pad.l+(i/364)*pw,yOf=v=>pad.t+ph-((v-mn)/(mx-mn))*ph;

  let g="",step=Math.max(1,Math.round((mx-mn)/6));
  for(let v=Math.ceil(mn/step)*step;v<=mx;v+=step){
    const y=yOf(v);g+='<line x1="'+pad.l+'" y1="'+y+'" x2="'+(W-pad.r)+'" y2="'+y+'" stroke="#eef2f6"/><text x="'+(pad.l-5)+'" y="'+(y+3.5)+'" text-anchor="end" fill="#94a3b8" font-size="'+(isMob?"9.5":"10")+'">'+v.toFixed(0)+'</text>';
  }

  let mTicks = "";
  const mFontSize = isMob ? "8.8" : "10";
  for(let k=0; k<365; k++){
    const calDoy = (anchor + k) % 365;
    let rem = calDoy, mIdx = 0;
    while(mIdx < 11 && rem >= mDays[mIdx]){ rem -= mDays[mIdx]; mIdx++; }
    if(rem === 0 && k < 352){
      const x = xOf(k + 14);
      mTicks += '<text x="' + x + '" y="' + (H - 7) + '" text-anchor="middle" fill="#64748b" font-size="' + mFontSize + '">' + mNames[mIdx] + '</text>';
    }
  }

  const ptsSx=sxArr.map((v,i)=>[xOf(i),yOf(v)]);
  const lineSx=buildSmoothPath(ptsSx);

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
    if(kEnd >= kStart){
      hi = renderHighlightSegment(ptsSx, kStart, kEnd, xOf, pad, ph) +
        '<line x1="'+xOf(kStart)+'" y1="'+pad.t+'" x2="'+xOf(kStart)+'" y2="'+(pad.t+ph)+'" stroke="#334155" stroke-width="1.3"/>' +
        '<line x1="'+xOf(kEnd)+'" y1="'+pad.t+'" x2="'+xOf(kEnd)+'" y2="'+(pad.t+ph)+'" stroke="#334155" stroke-width="1.3"/>';
    } else {
      hi = renderHighlightSegment(ptsSx, kStart, 364, xOf, pad, ph) +
        renderHighlightSegment(ptsSx, 0, kEnd, xOf, pad, ph) +
        '<line x1="'+xOf(kStart)+'" y1="'+pad.t+'" x2="'+xOf(kStart)+'" y2="'+(pad.t+ph)+'" stroke="#334155" stroke-width="1.3"/>' +
        '<line x1="'+xOf(kEnd)+'" y1="'+pad.t+'" x2="'+xOf(kEnd)+'" y2="'+(pad.t+ph)+'" stroke="#334155" stroke-width="1.3"/>';
    }
  }

  let alPathSvg = "";
  if(show4Y){
    const ptsAl = alArr.map((v,i)=>[xOf(i),yOf(v)]);
    const lineAl = buildSmoothPath(ptsAl);
    alPathSvg = '<path d="'+lineAl+'" fill="none" stroke="#4f46e5" stroke-width="1.5" stroke-opacity="0.88"/>';
  }

  box.innerHTML='<svg id="mSvg" width="'+W+'" height="'+H+'">'+defsSvg+g+mTicks+
    baseCurveSvg+
    alPathSvg+
    hi+'<line id="cL" x1="0" y1="'+pad.t+'" x2="0" y2="'+(pad.t+ph)+'" stroke="#64748b" stroke-dasharray="3,3" visibility="hidden"/></svg>';
  if(
