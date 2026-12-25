document.getElementById("root").innerHTML = `
<style>
  :root{--bg:#f3f5f8;--card:#fff;--bdr:#dfe4ec;--txt:#1e293b;--mut:#64748b;--teal:#009bb0;--red:#e0483e;--alp:#4f46e5}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--txt);font-size:12px;user-select:none;-webkit-text-size-adjust:100%}
  .top{min-height:44px;background:var(--card);border-bottom:1px solid var(--bdr);display:flex;align-items:center;justify-content:space-between;padding:5px 16px;gap:10px;flex-wrap:wrap}
  .top-l{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  .logo{font-weight:800;font-size:17px;color:#0f172a;letter-spacing:-.5px;cursor:pointer}.logo span{color:var(--teal)}
  .nav-tab{background:none;border:none;font-size:12.5px;font-weight:600;color:#475569;cursor:pointer;padding:6px 4px;border-bottom:2px solid transparent}
  .nav-tab:hover{color:var(--teal)}.nav-tab.active{color:#0f172a;border-bottom-color:var(--teal)}
  .srch{display:flex;align-items:center;gap:5px;background:#eef2f6;border:1px solid #d5dce6;border-radius:5px;padding:3px 8px}
  .srch select,.srch input{border:none;background:transparent;font-size:12px;font-weight:600;color:#334155;outline:none}
  .srch input{width:165px}
  .sub{background:var(--card);border-bottom:1px solid var(--bdr);padding:8px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;position:relative}
  .ttl{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .ttl h1{font-size:18px;font-weight:700;color:#0f172a}
  .ttl-sym{font-size:14px;color:#64748b;font-weight:500;margin-right:2px}
  .meta-pills{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap}
  .meta-pill{background:#f8fafc;border:1px solid #d5dce6;border-radius:4px;padding:2px 7px;font-size:11px;font-weight:500;color:#475569;line-height:1.3}
  .ctrls{display:flex;gap:6px;align-items:center;flex-wrap:wrap;position:relative}
  .btn{background:#fff;border:1px solid #d5dce6;padding:4px 9px;border-radius:4px;font-size:11.5px;font-weight:600;color:#334155;cursor:pointer}
  .btn:hover{border-color:var(--teal);color:var(--teal)}.btn.act{background:#e6f7f9;border-color:var(--teal);color:var(--teal)}
  .btn.shrt{background:#fdecec;border-color:var(--red);color:var(--red)}.btn.gry{background:#94a3b8;border-color:#94a3b8;color:#fff}
  .btn.teal-solid{background:var(--teal);border-color:var(--teal);color:#fff}
  .cyc-strip{display:inline-flex;align-items:center;gap:6px;background:#f8fafc;border:1px solid #d5dce6;border-radius:5px;padding:3px 9px;flex-wrap:wrap}
  .cyc-strip-lbl{font-size:11px;font-weight:600;color:#334155}
  .cyc-opt{cursor:pointer;font-size:11.5px;color:#64748b;font-weight:400;padding:1px 4px;border-radius:3px;transition:color .15s}
  .cyc-opt:hover{color:var(--teal);text-decoration:underline}
  .cyc-opt.active{font-weight:800;color:#0f172a;background:#e6f7f9;border:1px solid #bae6fd;color:#0e7490}
  .inline-yrs-bar{background:#fff;border-bottom:1px solid var(--bdr);padding:6px 16px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:11.5px;color:#334155}
  .inline-yrs-hdr{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
  .inline-yrs-list{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
  .iyr-item{display:inline-flex;align-items:center;gap:4px;cursor:pointer;font-size:11.5px;color:#475569;font-weight:500}
  .iyr-item input[type="checkbox"]{accent-color:var(--teal);width:14px;height:14px;cursor:pointer;border-radius:3px}
  .iyr-item.chk{color:#0f172a;font-weight:600}
  .dr-pop{display:none;position:absolute;right:0;top:36px;background:#fff;border:1px solid #cbd5e1;border-radius:5px;box-shadow:0 12px 30px rgba(15,23,42,.18);z-index:60;width:540px;max-width:95vw}
  .dr-pop.open{display:block}.dr-head{padding:8px 12px;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:600;color:#334155}
  .dr-body{display:grid;grid-template-columns:1fr 1fr 125px}.cal-col{padding:10px;border-right:1px solid #e2e8f0}
  .cal-nav{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;gap:4px}
  .cal-nav button{background:none;border:none;color:#64748b;cursor:pointer;font-weight:700;padding:2px 5px}
  .cal-nav select{border:1px solid #d5dce6;border-radius:3px;padding:2px 4px;font-size:11.5px;width:100%}
  .cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center;font-size:11px;margin-top:6px}
  .cal-day{padding:4px 0;border-radius:3px;cursor:pointer}.cal-day:hover{background:#e2e8f0}.cal-day.sel{background:var(--teal);color:#fff;font-weight:700}
  .dr-side{padding:10px;display:flex;flex-direction:column;justify-content:space-between}
  .dr-presets div{padding:5px 8px;cursor:pointer;border-radius:3px;text-align:center}.dr-presets div:hover{background:#f1f5f9;color:var(--teal);font-weight:600}
  .dr-btns{display:flex;flex-direction:column;gap:5px}.btn-apply{background:var(--teal);color:#fff;border:none;padding:6px;border-radius:4px;font-weight:600;cursor:pointer}
  .btn-cancel{background:#fff;color:var(--teal);border:1px solid var(--teal);padding:5px;border-radius:4px;font-weight:600;cursor:pointer}
  .pat-pop{display:none;position:absolute;right:0;top:36px;background:#fff;border:1px solid #cbd5e1;border-radius:6px;box-shadow:0 14px 34px rgba(15,23,42,.22);z-index:75;width:430px;max-width:95vw;padding:12px}
  .pat-pop.open{display:block}
  .pat-cols{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .pat-box{border:1px solid #e2e8f0;border-radius:5px;padding:8px;background:#fafbfc}
  .pat-dow{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:9.5px;font-weight:700;color:#94a3b8;margin-top:4px}
  .pat-foot{margin-top:10px;display:flex;justify-content:center;gap:8px}
  .flt-bar{display:none;background:#fff;border-bottom:1px solid var(--bdr);padding:10px 16px;font-size:11.5px;color:#475569}.flt-bar.open{display:block}
  .flt-row1{display:flex;gap:24px;flex-wrap:wrap;margin-bottom:8px}.flt-grp b{display:block;color:#334155;margin-bottom:3px;font-size:11px}
  .flt-lnk{cursor:pointer;margin-right:8px;color:#64748b}.flt-lnk:hover,.flt-lnk.on{color:var(--teal);font-weight:700;text-decoration:underline}
  .yr-list{display:flex;flex-wrap:wrap;gap:8px;margin-top:5px;max-height:110px;overflow-y:auto;padding:4px;border:1px solid #f1f5f9;border-radius:4px}
  .yr-item{display:inline-flex;align-items:center;gap:3px;cursor:pointer;font-size:11px;min-width:52px}
  .grid{display:grid;grid-template-columns:1fr 315px;gap:10px;padding:10px 14px;max-width:1900px;margin:0 auto}
  @media(max-width:1100px){.grid{grid-template-columns:1fr}}
  .card{background:var(--card);border:1px solid var(--bdr);border-radius:5px;padding:10px 12px}
  .ch{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:11.5px;color:var(--mut);font-weight:500;flex-wrap:wrap;gap:6px}
  .lcol{display:flex;flex-direction:column;gap:10px}.mchart{width:100%;height:330px;position:relative;cursor:crosshair}
  .tip{position:absolute;pointer-events:none;display:none;background:#1e293b;color:#fff;padding:4px 8px;border-radius:3px;font-size:10.5px;font-weight:700;z-index:15;white-space:nowrap}
  .sgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.schart{width:100%;height:155px}.twrap{overflow-x:auto;max-height:460px;-webkit-overflow-scrolling:touch}
  table{width:100%;border-collapse:collapse;text-align:right;font-size:11.5px}
  th{background:#f8fafc;color:#475569;font-weight:700;padding:7px 8px;border-bottom:1px solid var(--bdr);position:sticky;top:0;white-space:nowrap}
  th:first-child,td:first-child{text-align:left}td{padding:6px 8px;border-bottom:1px solid #f1f5f9;color:#334155;white-space:nowrap}
  tr:hover{background:#f8fafc}.pos{color:var(--teal);font-weight:600}.neg{color:var(--red);font-weight:600}
  .rcol{display:flex;flex-direction:column;gap:8px;position:relative}
  .dnav{display:flex;align-items:center;justify-content:space-between;background:var(--teal);color:#fff;border-radius:4px;overflow:hidden}
  .dnav button{background:rgba(0,0,0,.12);border:none;color:#fff;font-weight:700;padding:6px 10px;cursor:pointer}
  .dnav button:hover{background:rgba(0,0,0,.22)}
  .dnav span{font-weight:700;font-size:12px;cursor:pointer;padding:5px 10px;flex:1;text-align:center}
  .dnav span:hover{text-decoration:underline}
  .donut{display:flex;flex-direction:column;align-items:center;padding:6px 0 4px}.leg{display:flex;gap:12px;font-size:10.5px;margin-top:3px;color:var(--mut)}
  .dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:4px}
  .srow{display:grid;grid-template-columns:1fr 1fr;gap:5px;text-align:center}.srow3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;text-align:center}
  .sbox{background:#f8fafc;border:1px solid #edf2f7;border-radius:4px;padding:4px}
  .sval{font-size:12.5px;font-weight:700;color:var(--teal)}.sval.red{color:var(--red)}.sval.dk{color:#334155;font-size:11.5px}.sval.al{color:var(--alp);font-size:11px;font-weight:700}
  .slbl{font-size:9px;color:var(--mut);margin-top:1px}.slbl.al{color:#6366f1;font-weight:600}
  .sttl{font-size:10px;font-weight:700;color:var(--mut);text-align:center;margin:4px 0 3px;border-top:1px solid #f1f5f9;padding-top:3px}
  .rec-card{margin-top:8px;border:1.5px solid #bae6fd;background:linear-gradient(180deg,#f0fdfa,#f5f7ff);border-radius:6px;padding:9px}
  .rec-hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;padding-bottom:5px;border-bottom:1px solid #e2e8f0}
  .rec-pill{background:#009bb0;color:#fff;font-weight:800;font-size:11px;padding:2px 8px;border-radius:4px;letter-spacing:.4px}
  .rec-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;text-align:center}
  .rec-box{background:#fff;border-radius:5px;padding:7px 5px;border:1px solid #e2e8f0}
  .rec-box-avg{margin-top:6px;background:#fff;border-radius:5px;padding:7px 8px;border:1.5px solid #99f6e4;text-align:center}
  .rec-big{font-size:19px;font-weight:800;line-height:1.15;margin:2px 0}
  .rec-prob{font-size:11.5px;font-weight:700;color:#334155;margin-top:2px}
  .badge{font-size:11px;padding:3px 8px;border-radius:4px;background:#dcfce7;color:#166534;font-weight:600}
  .scr-view{display:block}.scr-banner{background:linear-gradient(90deg,#00899c,#00a6bc);color:#fff;padding:18px 24px}
  .scr-banner h2{font-size:19px;font-weight:600;margin-bottom:4px}.scr-banner p{font-size:12px;opacity:.92}
  .scr-sx-wrap{background:#fff;border-bottom:1px solid #e2e8f0;padding:10px 24px 12px;border-left:4px solid var(--teal)}
  .scr-filters{display:grid;grid-template-columns:repeat(7,minmax(120px,1fr));gap:10px;align-items:end;margin-top:6px}
  .scr-alpha-bar{background:#f5f7ff;border-bottom:1px solid var(--bdr);padding:9px 24px;border-left:4px solid var(--alp);display:flex;gap:14px;flex-wrap:wrap;align-items:center;font-size:11.5px;color:#334155}
  .scr-alpha-bar select{padding:4px 7px;border:1px solid #c7d2fe;border-radius:4px;font-size:11.5px;background:#fff;color:#1e293b}
  .tag-sx{display:inline-block;background:#e6f7f9;color:#00899c;border:1px solid #bae6fd;font-size:10px;font-weight:800;padding:1px 6px;border-radius:3px;letter-spacing:.3px}
  .tag-al{display:inline-block;background:#eef2ff;color:#4f46e5;border:1px solid #c7d2fe;font-size:10px;font-weight:800;padding:1px 6px;border-radius:3px;letter-spacing:.3px}
  th.th-sx{background:#e6f7f9;color:#0e7490;border-bottom:1px solid #bae6fd}
  td.td-sx{background:#f4fbfc}
  th.th-al{background:#eef2ff;color:#3730a3;border-bottom:1px solid #c7d2fe}
  td.td-al{background:#fafaff}
  @media(max-width:1150px){.scr-filters{grid-template-columns:repeat(2,1fr)}}
  .sf-grp label{display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:4px}
  .sf-grp select,.sf-grp input{width:100%;padding:6px 8px;border:1px solid #cbd5e1;border-radius:4px;font-size:12px;color:#1e293b;background:#fff}
  .dir-radios{display:flex;gap:8px;align-items:center;height:30px;font-size:12px;font-weight:600}
  .dir-radios label{display:inline-flex;align-items:center;gap:4px;margin:0;cursor:pointer}
  .scr-main{padding:14px 24px;max-width:1900px;margin:0 auto}.scr-topbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px}
  .scr-count{font-size:15px;font-weight:600;color:#334155}.scr-row{cursor:pointer}.scr-row:hover{background:#e6f7f9!important}
  .prog-bar{height:5px;background:#e2e8f0;border-radius:3px;overflow:hidden;margin-bottom:8px;display:none}.prog-fill{height:100%;background:var(--teal);width:0%;transition:width .25s}
  .pg-btns{display:flex;gap:4px;align-items:center;flex-wrap:wrap}

  @media(max-width:768px){
    .top{padding:8px 10px;gap:6px}
    .top-l{width:100%;justify-content:space-between;gap:6px}
    .srch{flex:1;min-width:140px;padding:4px 6px}
    .srch select,.srch input{width:100%;font-size:13px}
    #statusBadge{width:100%;text-align:center;font-size:10.5px}
    .sub{padding:8px 10px}
    .ttl h1{font-size:16px}
    .ctrls{width:100%;gap:5px}
    .ctrls .btn{padding:6px 8px;font-size:11.5px;flex:1 1 auto;text-align:center}
    .dr-body{grid-template-columns:1fr}
    .cal-col{border-right:none;border-bottom:1px solid #e2e8f0}
    .pat-cols{grid-template-columns:1fr}
    .grid{padding:8px 8px;gap:8px}
    .mchart{height:245px}
    .sgrid{grid-template-columns:1fr}
    .schart{height:145px}
    .scr-banner{padding:12px 12px}
    .scr-banner h2{font-size:16px}
    .scr-sx-wrap{padding:10px 10px}
    .scr-filters{grid-template-columns:1fr 1fr;gap:8px}
    .scr-filters .sf-grp:last-child{grid-column:1 / -1}
    .dir-radios{height:auto;flex-wrap:wrap;justify-content:space-between}
    .dir-radios .btn.teal-solid{padding:7px 14px;font-size:12.5px}
    .scr-alpha-bar{padding:8px 10px;gap:8px;font-size:11px}
    .scr-alpha-bar > span{display:flex;align-items:center;justify-content:space-between;width:48%}
    .scr-alpha-bar select{max-width:125px}
    .scr-main{padding:10px 8px}
    .scr-count{font-size:13px;width:100%}
    .pg-btns{width:100%;justify-content:space-between}
    #scrTBody td:nth-child(2),#screenerView thead th:nth-child(2){position:sticky;left:0;background:#fff;z-index:2;border-right:1px solid #e2e8f0}
    #screenerView thead th:nth-child(2){background:#f8fafc;z-index:3}
  }
</style>
<header class="top">
  <div class="top-l">
    <div class="logo" onclick="switchView('screener')">season<span>ax</span></div>
    <button class="nav-tab" id="tabChart" onclick="switchView('chart')">Seasonal Chart</button>
    <button class="nav-tab active" id="tabScreener" onclick="switchView('screener')">Screener</button>
    <div class="srch"><span>📋</span>
      <select id="presetSel" onchange="switchView('chart');loadLive(this.value)">
        <option value="SPY">S&P 500 ETF (SPY)</option><option value="QQQ">NASDAQ 100 ETF (QQQ)</option>
        <option value="DIA">Dow Jones ETF (DIA)</option><option value="AAPL">Apple (AAPL)</option>
        <option value="NVDA">NVIDIA (NVDA)</option><option value="MSFT">Microsoft (MSFT)</option>
        <option value="RHM.DE">Rheinmetall (RHM.DE)</option><option value="SAP.DE">SAP SE (SAP.DE)</option>
        <option value="MC.PA">LVMH (MC.PA)</option><option value="NESN.SW">Nestle (NESN.SW)</option>
        <option value="XAU/USD">Gold Spot (XAU/USD)</option><option value="EUR/USD">EUR / USD (EUR/USD)</option><option value="BTC/USD">Bitcoin (BTC/USD)</option>
      </select>
    </div>
    <div class="srch"><span>🔍</span>
      <input id="customSym" list="globalSymList" placeholder="Search name or ticker (ex: RHM.DE, Rheinmetall)" onfocus="if(typeof populateGlobalSearchDatalist==='function')populateGlobalSearchDatalist()" onkeydown="if(event.key==='Enter'&&this.value.trim()){resolveAndLoadSearch(this.value)}">
      <datalist id="globalSymList"></datalist>
      <button class="btn" style="padding:2px 7px" onclick="resolveAndLoadSearch(document.getElementById('customSym').value)">Go</button>
    </div>
  </div>
  <div id="statusBadge" class="badge">● Screener Pregătit</div>
</header>
<div id="chartView" style="display:none">
  <div class="sub">
    <div class="ttl">
      <h1 id="tN">SPY</h1>
      <span class="ttl-sym" id="tSym">SPY</span>
      <div class="meta-pills" id="tMetaPills"></div>
    </div>
    <div class="ctrls">
      <div class="cyc-strip" id="chartCycleBar">
        <span class="cyc-strip-lbl">U.S. presidential elections:</span>
        <span class="cyc-opt active" data-cyc="all" onclick="selectChartElectionCycle('all')">All</span>
        <span class="cyc-opt" data-cyc="elec" onclick="selectChartElectionCycle('elec')">Election years</span>
        <span class="cyc-opt" data-cyc="post" onclick="selectChartElectionCycle('post')">Post-election years</span>
        <span class="cyc-opt" data-cyc="mid" onclick="selectChartElectionCycle('mid')">Midterm years</span>
        <span class="cyc-opt" data-cyc="pre" onclick="selectChartElectionCycle('pre')">Pre-election years</span>
      </div>
      <button class="btn act" id="bL" onclick="setDir('long')">▲ Long</button>
      <button class="btn" id="bS" onclick="setDir('short')">▼ Short</button>
      <button class="btn" onclick="shiftChart(-14)">&lt;</button><button class="btn" onclick="shiftChart(14)">&gt;</button>
      <button class="btn" id="bY" onclick="toggleDR()">10 years ▾</button>
      <button class="btn" id="bFlt" onclick="toggleFlt()">Filter ▾</button>
      <button class="btn" onclick="resetOpt()">↺ Reset</button><button class="btn" onclick="expCSV()">⬇ Export CSV</button>
      <div class="dr-pop" id="drPop">
        <div class="dr-head">Date range for the Seasonal Chart</div>
        <div class="dr-body">
          <div class="cal-col">
            <div class="cal-nav"><button onclick="stepCal('s','y',-1)">&lt;</button><select id="calSY" onchange="renderCals()"></select><button onclick="stepCal('s','y',1)">&gt;</button></div>
            <div class="cal-nav"><button onclick="stepCal('s','m',-1)">&lt;</button><select id="calSM" onchange="renderCals()"></select><button onclick="stepCal('s','m',1)">&gt;</button></div>
            <div class="cal-grid" id="calSGrid"></div>
          </div>
          <div class="cal-col">
            <div class="cal-nav"><button onclick="stepCal('e','y',-1)">&lt;</button><select id="calEY" onchange="renderCals()"></select><button onclick="stepCal('e','y',1)">&gt;</button></div>
            <div class="cal-nav"><button onclick="stepCal('e','m',-1)">&lt;</button><select id="calEM" onchange="renderCals()"></select><button onclick="stepCal('e','m',1)">&gt;</button></div>
            <div class="cal-grid" id="calEGrid"></div>
          </div>
          <div class="dr-side">
            <div class="dr-presets">
              <div onclick="setPresetYrs(5)">5 years</div><div onclick="setPresetYrs(10)">10 years</div>
              <div onclick="setPresetYrs(15)">15 years</div><div onclick="setPresetYrs(25)">25 years</div><div onclick="setPresetYrs(999)">All history</div>
            </div>
            <div class="dr-btns"><button class="btn-apply" onclick="applyDR()">Apply</button><button class="btn-cancel" onclick="closeDR()">Cancel</button></div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="inline-yrs-bar" id="inlineYrsBar">
    <div class="inline-yrs-hdr">
      <b style="color:#334155">Select years to display:</b>
      <span class="flt-lnk" style="color:var(--teal);font-weight:600;margin-right:4px" onclick="toggleInlineAllYrs(true)">All</span>
      <span class="flt-lnk" style="color:var(--teal);font-weight:600;margin-right:4px" onclick="toggleInlineAllYrs(false)">None</span>
    </div>
    <div class="inline-yrs-list" id="inlineYrCheckboxes"></div>
  </div>
  <div class="flt-bar" id="fltBar">
    <div class="flt-row1">
      <div class="flt-grp"><b>Market trend:</b><span class="flt-lnk" onclick="filterCycle('bull')">Bullish</span><span class="flt-lnk" onclick="filterCycle('bear')">Bearish</span></div>
      <div class="flt-grp"><b>2-year cycle:</b><span class="flt-lnk" onclick="filterCycle('even')">Even years</span><span class="flt-lnk" onclick="filterCycle('odd')">Odd years</span></div>
      <div class="flt-grp"><b>U.S. presidential elections:</b><span class="flt-lnk" data-cyc="all" onclick="selectChartElectionCycle('all')">All</span><span class="flt-lnk" data-cyc="elec" onclick="selectChartElectionCycle('elec')">Election years</span><span class="flt-lnk" data-cyc="post" onclick="selectChartElectionCycle('post')">Post-election years</span><span class="flt-lnk" data-cyc="mid" onclick="selectChartElectionCycle('mid')">Midterm years</span><span class="flt-lnk" data-cyc="pre" onclick="selectChartElectionCycle('pre')">Pre-election years</span></div>
    </div>
    <div><b style="color:#334155">Select years to display (<span id="availCntLbl">0</span> ani disponibili):</b><span class="flt-lnk on" onclick="setAllYrs(true)">All</span><span class="flt-lnk" onclick="setAllYrs(false)">None</span><div class="yr-list" id="yrCheckboxes"></div></div>
  </div>
  <div class="grid">
    <div class="lcol">
      <div class="card">
        <div class="ch">
          <span id="cSub">Seasonal trend (Real Daily Closes)</span>
          <div style="display:flex;align-items:center;gap:12px">
            <span><i class="dot" style="background:#009bb0"></i><b style="color:#009bb0">Seasonax (Arith.)</b></span>
            <span><i class="dot" style="background:#4f46e5"></i><b style="color:#4f46e5">4Y Alpha (Quant)</b></span>
            <span id="wLbl" style="color:var(--teal);font-weight:700">01 May – 18 Aug</span>
          </div>
        </div>
        <div class="mchart" id="mC"><div class="tip" id="tip"></div></div>
      </div>
      <div class="sgrid">
        <div class="card"><div class="ch" style="justify-content:center;font-weight:600;color:#475569">Cumulative profit</div><div class="schart" id="cumC"></div></div>
        <div class="card"><div class="ch" style="justify-content:center;font-weight:600;color:#475569">Individual returns</div><div class="schart" id="barC"></div></div>
      </div>
      <div class="card">
        <div class="twrap">
          <table>
            <thead>
              <tr>
                <th>Start date</th><th>Start price</th><th>End date</th><th>End price</th>
                <th>Max rise</th><th>Max drop</th><th>Profit</th><th>Profit %</th>
                <th class="th-sx" title="Point-in-Time: evaluat strict față de targetul Seasonax calculat din anii anteriori">SX Hit Target (PiT)</th>
                <th class="th-al">4Y Vol. Factor</th><th class="th-al" title="Point-in-Time: evaluat strict față de targetul 4Y Alpha calculat din anii anteriori">4Y Hit Target (PiT)</th>
              </tr>
            </thead>
            <tbody id="tB"></tbody>
          </table>
        </div>
      </div>
    </div>
    <aside class="rcol">
      <div class="card">
        <div class="dnav"><button onclick="shiftD(-1)">◀</button><span id="sW" onclick="togglePatPop()" title="Click pentru a alege data de start și final">01 May – 18 Aug ▾</span><button onclick="shiftD(1)">▶</button></div>
        <div class="pat-pop" id="patPop">
          <div class="pat-cols">
            <div class="pat-box">
              <div class="cal-nav"><button onclick="stepPatM('s',-1)">&lt;</button><select id="patSM" onchange="renderPatCals()"></select><button onclick="stepPatM('s',1)">&gt;</button></div>
              <div class="pat-dow"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
              <div class="cal-grid" id="patSGrid"></div>
            </div>
            <div class="pat-box">
              <div class="cal-nav"><button onclick="stepPatM('e',-1)">&lt;</button><select id="patEM" onchange="renderPatCals()"></select><button onclick="stepPatM('e',1)">&gt;</button></div>
              <div class="pat-dow"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
              <div class="cal-grid" id="patEGrid"></div>
            </div>
          </div>
          <div class="pat-foot">
            <button class="btn-apply" style="padding:6px 24px" onclick="applyPatDates()">Apply</button>
            <button class="btn-cancel" style="padding:5px 14px" onclick="closePatPop()">Cancel</button>
          </div>
        </div>
        <div class="donut">
          <svg width="88" height="88" viewBox="0 0 36 36">
            <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#cbd5e1" stroke-width="4.6"/>
            <path id="dA" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#009bb0" stroke-width="4.6" stroke-dasharray="0,100"/>
            <text x="18" y="20.5" text-anchor="middle" font-size="6.8" font-weight="bold" fill="#1e293b" id="dT">0%</text>
          </svg>
          <div class="leg"><span><i class="dot" style="background:#009bb0"></i><b id="wP">0%</b> Pattern</span><span><i class="dot" style="background:#cbd5e1"></i><b id="lP">100%</b> Rest</span></div>
        </div>
        <div class="srow">
          <div class="sbox"><div class="sval" id="kAnn">+0.00%</div><div class="slbl">Annualized return</div><div class="sval al" id="k4Ann">+0.00%</div><div class="slbl al">4Y Annualized</div></div>
          <div class="sbox"><div class="sval" id="kWin">0.00%</div><div class="slbl">Win rate</div><div class="sval al" id="k4Win">0.00%</div><div class="slbl al">4Y Hit / Win</div></div>
        </div>
        <div class="sttl">Return</div>
        <div class="srow">
          <div class="sbox"><div class="sval" id="kAvg">+0.00%</div><div class="slbl">Average return</div><div class="sval al" id="k4Avg">+0.00%</div><div class="slbl al">4Y Average</div><div class="sval" id="kAG" style="font-size:11px;margin-top:2px">+0.00%</div><div class="slbl">Annualized gain</div><div class="sval al" id="k4AG">+0.00%</div><div class="slbl al">4Y Ann. gain</div></div>
          <div class="sbox"><div class="sval" id="kMed">+0.00%</div><div class="slbl">Median return</div><div class="sval al" id="k4Med">+0.00%</div><div class="slbl al">4Y Median</div><div class="sval" id="kAL" style="font-size:11px;margin-top:2px">+0.00%</div><div class="slbl">Annualized loss</div><div class="sval al" id="k4AL">+0.00%</div><div class="slbl al">4Y Ann. loss</div></div>
        </div>
        <div class="sttl">Profit</div>
        <div class="srow">
          <div class="sbox"><div class="sval" id="kTot">+0.00</div><div class="slbl">Total profit</div><div class="sval al" id="k4Tot">+0.00</div><div class="slbl al">4Y Total</div></div>
          <div class="sbox"><div class="sval" id="kAvP">+0.00</div><div class="slbl">Average profit</div><div class="sval al" id="k4AvP">+0.00</div><div class="slbl al">4Y Average</div></div>
        </div>
        <div class="sttl">Gains / Losses</div>
        <div class="srow">
          <div class="sbox"><div class="sval" id="kGn">0</div><div class="slbl">Gains</div><div class="sval al" id="k4Gn">0</div><div class="slbl al">4Y Gains</div><div class="sval" id="kAvG" style="font-size:11px">+0.00%</div><div class="slbl">Avg gain</div><div class="sval al" id="k4AvG">+0.00%</div><div class="slbl al">4Y Avg gain</div><div class="sval" id="kMxG" style="font-size:11px">+0.00%</div><div class="slbl">Max profit</div><div class="sval al" id="k4MxG">+0.00%</div><div class="slbl al">4Y Max profit</div></div>
          <div class="sbox"><div class="sval red" id="kLs">0</div><div class="slbl">Losses</div><div class="sval al" id="k4Ls">0</div><div class="slbl al">4Y Losses</div><div class="sval red" id="kAvL" style="font-size:11px">-0.00%</div><div class="slbl">Avg loss</div><div class="sval al" id="k4AvL">-0.00%</div><div class="slbl al">4Y Avg loss</div><div class="sval red" id="kMxL" style="font-size:11px">-0.00%</div><div class="slbl">Max loss</div><div class="sval al" id="k4MxL">-0.00%</div><div class="slbl al">4Y Max loss</div></div>
        </div>
        <div class="sttl">Risk metrics &amp; 4Y Edge</div>
        <div class="srow3">
          <div class="sbox"><div class="sval dk" id="kTrd">0</div><div class="slbl">Trades</div></div><div class="sbox"><div class="sval dk" id="kTD">0</div><div class="slbl">Trading days</div></div><div class="sbox"><div class="sval dk" id="kDys">0</div><div class="slbl">Calendar days</div></div>
          <div class="sbox"><div class="sval dk" id="kVol">0.00%</div><div class="slbl">Volatility</div><div class="sval al" id="k4Vol">0.00%</div><div class="slbl al">4Y Vol.</div></div>
          <div class="sbox"><div class="sval dk" id="kShp">0.00</div><div class="slbl">Sharpe</div><div class="sval al" id="k4Shp">0.00</div><div class="slbl al">4Y Sharpe</div></div>
          <div class="sbox"><div class="sval red" id="kDD">-0.00%</div><div class="slbl">Max drop</div><div class="sval al" id="k4DD">-0.00%</div><div class="slbl al">4Y Drop</div></div>
          <div class="sbox" style="background:#f5f7ff"><div class="sval al" id="kAcQ">+0.00%</div><div class="slbl al">4Y Quant</div></div>
          <div class="sbox" style="background:#f5f7ff"><div class="sval al" id="kAcV">1.00x</div><div class="slbl al">4Y Factor</div></div>
          <div class="sbox" style="background:#f5f7ff"><div class="sval al" id="kAcO">0%</div><div class="slbl al">4Y Odds</div></div>
        </div>
        <div class="rec-card">
          <div class="rec-hdr">
            <span style="font-weight:800;font-size:11px;color:#0f172a">TARGET &amp; PROBABILITY</span>
            <span class="rec-pill" id="recDirBadge">▲ BUY (LONG)</span>
          </div>
          <div class="rec-grid">
            <div class="rec-box" style="border-color:#bae6fd">
              <div style="font-size:10px;font-weight:800;color:#009bb0">SEASONAX TARGET</div>
              <div class="rec-big" id="recSxPct" style="color:#009bb0">+0.00%</div>
              <div class="rec-prob" id="recSxProb">Prob: 0% • 0% Hit</div>
            </div>
            <div class="rec-box" style="border-color:#c7d2fe;background:#fafaff">
              <div style="font-size:10px;font-weight:800;color:#4f46e5">4Y ALPHA TARGET</div>
              <div class="rec-big" id="rec4yPct" style="color:#4f46e5">+0.00%</div>
              <div class="rec-prob" id="rec4yProb">Odds: 0% • 0% Hit</div>
            </div>
          </div>
          <div class="rec-box-avg">
            <div style="font-size:10px;font-weight:800;color:#0f766e">COMBINED TARGET (AVG)</div>
            <div class="rec-big" id="recAvgPct" style="color:#0f766e">+0.00%</div>
            <div class="rec-prob" id="recAvgProb">Avg Prob: 0% • 0% Hit</div>
          </div>
        </div>
      </div>
    </aside>
  </div>
</div>
<div id="screenerView" class="scr-view"></div>
`;

function selectChartElectionCycle(cyc){
  if(typeof st === "undefined" || !st.availYrs) return;
  st.activeChartCycle = cyc;
  const maxSpan = st.activeYearsSpan || st.availYrs.length;
  const baseYrs = st.availYrs.slice(-maxSpan);
  if(cyc === "all"){
    st.selectedYrs = [...baseYrs];
  } else {
    st.selectedYrs = baseYrs.filter(y => typeof matchesElectionCycle === "function" && matchesElectionCycle(y, cyc));
  }
  document.querySelectorAll("#yrCheckboxes input[type='checkbox']").forEach(cb => {
    cb.checked = st.selectedYrs.includes(Number(cb.value));
  });
  if(typeof syncActiveElectionCycleUI === "function") syncActiveElectionCycleUI(st.selectedYrs);
  if(typeof calc === "function") calc();
}

function toggleInlineYear(yr, checked){
  if(typeof st === "undefined") return;
  st.activeChartCycle = "custom";
  const yNum = Number(yr);
  if(checked){
    if(!st.selectedYrs.includes(yNum)) st.selectedYrs.push(yNum);
  } else {
    st.selectedYrs = st.selectedYrs.filter(y => y !== yNum);
  }
  st.selectedYrs.sort((a, b) => a - b);
  document.querySelectorAll("#yrCheckboxes input[type='checkbox']").forEach(cb => {
    cb.checked = st.selectedYrs.includes(Number(cb.value));
  });
  if(typeof calc === "function") calc();
}

function toggleInlineAllYrs(flag){
  if(typeof st === "undefined" || !st.availYrs) return;
  const maxSpan = st.activeYearsSpan || st.availYrs.length;
  const scopeYrs = st.availYrs.slice(-maxSpan);
  st.selectedYrs = flag ? [...scopeYrs] : [];
  st.activeChartCycle = flag ? "all" : "custom";
  document.querySelectorAll("#yrCheckboxes input[type='checkbox']").forEach(cb => {
    cb.checked = st.selectedYrs.includes(Number(cb.value));
  });
  if(typeof calc === "function") calc();
}
