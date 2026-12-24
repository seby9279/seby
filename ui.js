document.getElementById("root").innerHTML = `
<style>
  :root{--bg:#f3f5f8;--card:#fff;--bdr:#dfe4ec;--txt:#1e293b;--mut:#64748b;--teal:#009bb0;--red:#e0483e;--alp:#4f46e5}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--txt);font-size:12px;user-select:none}
  .top{min-height:44px;background:var(--card);border-bottom:1px solid var(--bdr);display:flex;align-items:center;justify-content:space-between;padding:5px 16px;gap:10px;flex-wrap:wrap}
  .top-l{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  .logo{font-weight:800;font-size:17px;color:#0f172a;letter-spacing:-.5px;cursor:pointer}.logo span{color:var(--teal)}
  .nav-tab{background:none;border:none;font-size:12.5px;font-weight:600;color:#475569;cursor:pointer;padding:6px 4px;border-bottom:2px solid transparent}
  .nav-tab:hover{color:var(--teal)}.nav-tab.active{color:#0f172a;border-bottom-color:var(--teal)}
  .srch{display:flex;align-items:center;gap:5px;background:#eef2f6;border:1px solid #d5dce6;border-radius:5px;padding:3px 8px}
  .srch select,.srch input{border:none;background:transparent;font-size:12px;font-weight:600;color:#334155;outline:none}
  .srch input{width:115px;text-transform:uppercase}
  .sub{background:var(--card);border-bottom:1px solid var(--bdr);padding:8px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;position:relative}
  .ttl{display:flex;align-items:baseline;gap:8px}.ttl h1{font-size:17px;font-weight:700}.ttl span{font-size:12px;color:var(--mut);font-weight:500}
  .ctrls{display:flex;gap:6px;align-items:center;flex-wrap:wrap;position:relative}
  .btn{background:#fff;border:1px solid #d5dce6;padding:4px 9px;border-radius:4px;font-size:11.5px;font-weight:600;color:#334155;cursor:pointer}
  .btn:hover{border-color:var(--teal);color:var(--teal)}.btn.act{background:#e6f7f9;border-color:var(--teal);color:var(--teal)}
  .btn.shrt{background:#fdecec;border-color:var(--red);color:var(--red)}.btn.gry{background:#94a3b8;border-color:#94a3b8;color:#fff}
  .btn.teal-solid{background:var(--teal);border-color:var(--teal);color:#fff}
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
  .sgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.schart{width:100%;height:155px}.twrap{overflow-x:auto;max-height:460px}
  table{width:100%;border-collapse:collapse;text-align:right;font-size:11.5px}
  th{background:#f8fafc;color:#475569;font-weight:700;padding:7px 8px;border-bottom:1px solid var(--bdr);position:sticky;top:0;white-space:nowrap}
  th:first-child,td:first-child{text-align:left}td{padding:6px 8px;border-bottom:1px solid #f1f5f9;color:#334155;white-space:nowrap}
  tr:hover{background:#f8fafc}.pos{color:var(--teal);font-weight:600}.neg{color:var(--red);font-weight:600}
  .rcol{display:flex;flex-direction:column;gap:8px}.dnav{display:flex;align-items:center;justify-content:space-between;background:var(--teal);color:#fff;border-radius:4px;overflow:hidden}
  .dnav button{background:rgba(0,0,0,.1);border:none;color:#fff;font-weight:700;padding:6px 10px;cursor:pointer}.dnav span{font-weight:700;font-size:12px}
  .donut{display:flex;flex-direction:column;align-items:center;padding:6px 0 4px}.leg{display:flex;gap:12px;font-size:10.5px;margin-top:3px;color:var(--mut)}
  .dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:4px}
  .srow{display:grid;grid-template-columns:1fr 1fr;gap:5px;text-align:center}.srow3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;text-align:center}
  .sbox{background:#f8fafc;border:1px solid #edf2f7;border-radius:4px;padding:4px}
  .sval{font-size:12.5px;font-weight:700;color:var(--teal)}.sval.red{color:var(--red)}.sval.dk{color:#334155;font-size:11.5px}.sval.al{color:var(--alp);font-size:11px;font-weight:700}
  .slbl{font-size:9px;color:var(--mut);margin-top:1px}.slbl.al{color:#6366f1;font-weight:600}
  .sttl{font-size:10px;font-weight:700;color:var(--mut);text-align:center;margin:4px 0 3px;border-top:1px solid #f1f5f9;padding-top:3px}
  .badge{font-size:11px;padding:3px 8px;border-radius:4px;background:#dcfce7;color:#166534;font-weight:600}
  .scr-view{display:block}.scr-banner{background:linear-gradient(90deg,#00899c,#00a6bc);color:#fff;padding:18px 24px}
  .scr-banner h2{font-size:19px;font-weight:600;margin-bottom:4px}.scr-banner p{font-size:12px;opacity:.92}
  .scr-sx-wrap{background:#fff;border-bottom:1px solid #e2e8f0;padding:10px 24px 12px;border-left:4px solid var(--teal)}
  .scr-filters{display:grid;grid-template-columns:repeat(7,minmax(120px,1fr));gap:10px;align-items:end;margin-top:6px}
  .scr-alpha-bar{background:#f5f7ff;border-bottom:1px solid var(--bdr);padding:9px 24px;border-left:4px solid var(--alp);display:flex;gap:14px;flex-wrap:wrap;align-items:center;font-size:11.5px;color:#334155}
  .scr-alpha-bar select{padding:4px 7px;border:1px solid #c7d2fe;border-radius:4px;font-size:11.5px;background:#fff;color:#1e293b}
  .tag-sx{display:inline-block;background:#e6f7f9;color:#00899c;border:1px solid #bae6fd;font-size:10px;font-weight:800;padding:1px 6px;border-radius:3px;letter-spacing:.3px}
  .tag-al{display:inline-block;background:#eef2ff;color:#4f46e5;border:1px solid #c7d2fe;font-size:10px;font-weight:800;padding:1px 6px;border-radius:3px;letter-spacing:.3px}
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
  .pg-btns{display:flex;gap:4px;align-items:center}
</style>
<header class="top">
  <div class="top-l">
    <div class="logo" onclick="switchView('screener')">season<span>ax</span></div>
    <button class="nav-tab" id="tabChart" onclick="switchView('chart')">Seasonal Chart</button>
    <button class="nav-tab active" id="tabScreener" onclick="switchView('screener')">Screener</button>
    <div class="srch"><span>📋</span>
      <select id="presetSel" onchange="switchView('chart');loadLive(this.value)">
        <option value="SPY">S&P 500 ETF (SPY • 34 ani)</option><option value="QQQ">NASDAQ 100 ETF (QQQ • 27 ani)</option>
        <option value="DIA">Dow Jones ETF (DIA • 28 ani)</option><option value="AAPL">Apple (AAPL • 46 ani)</option>
        <option value="NVDA">NVIDIA (NVDA • 27 ani)</option><option value="MSFT">Microsoft (MSFT • 40 ani)</option>
        <option value="XAU/USD">Gold Spot (XAU/USD)</option><option value="EUR/USD">EUR / USD (EUR/USD)</option><option value="BTC/USD">Bitcoin (BTC/USD)</option>
      </select>
    </div>
    <div class="srch"><span>🔍</span>
      <input id="customSym" placeholder="Search (ex: TSLA)" onkeydown="if(event.key==='Enter'&&this.value.trim()){switchView('chart');loadLive(this.value.trim().toUpperCase())}">
      <button class="btn" style="padding:2px 7px" onclick="const v=document.getElementById('customSym').value.trim().toUpperCase();if(v){switchView('chart');loadLive(v)}">Go</button>
    </div>
  </div>
  <div id="statusBadge" class="badge">● Screener Pregătit</div>
</header>
<div id="chartView" style="display:none">
  <div class="sub">
    <div class="ttl"><h1 id="tN">SPY</h1><span id="tT">100% Date Zilnice Reale</span></div>
    <div class="ctrls">
      <button class="btn act" id="bL" onclick="setDir('long')">▲ Long</button>
      <button class="btn" id="bS" onclick="setDir('short')">▼ Short</button>
      <button class="btn" onclick="shiftD(-1)">&lt;</button><button class="btn" onclick="shiftD(1)">&gt;</button>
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
  <div class="flt-bar" id="fltBar">
    <div class="flt-row1">
      <div class="flt-grp"><b>Market trend:</b><span class="flt-lnk" onclick="filterCycle('bull')">Bullish</span><span class="flt-lnk" onclick="filterCycle('bear')">Bearish</span></div>
      <div class="flt-grp"><b>2-year cycle:</b><span class="flt-lnk" onclick="filterCycle('even')">Even years</span><span class="flt-lnk" onclick="filterCycle('odd')">Odd years</span></div>
      <div class="flt-grp"><b>U.S. presidential elections:</b><span class="flt-lnk" onclick="filterCycle('elec')">Election years</span><span class="flt-lnk" onclick="filterCycle('post')">Post-election years</span><span class="flt-lnk" onclick="filterCycle('mid')">Midterm years</span><span class="flt-lnk" onclick="filterCycle('pre')">Pre-election years</span></div>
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
                <th>Profit</th><th>Profit %</th><th>Max rise</th><th>Max drop</th>
                <th class="th-al">4Y Quant %</th><th class="th-al">4Y Vol. Factor</th><th class="th-al">4Y Hit Target</th>
              </tr>
            </thead>
            <tbody id="tB"></tbody>
          </table>
        </div>
      </div>
    </div>
    <aside class="rcol">
      <div class="card">
        <div class="dnav"><button onclick="shiftD(-1)">◀</button><span id="sW">01 May – 18 Aug</span><button onclick="shiftD(1)">▶</button></div>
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
      </div>
    </aside>
  </div>
</div>
<div id="screenerView" class="scr-view">
  <div class="scr-banner"><h2>Seasonality Screener</h2><p>Spot better seasonal opportunities faster across all S&amp;P 500 companies. It only takes one click.</p></div>
  <div class="scr-sx-wrap">
    <div><span class="tag-sx">SEASONAX FILTERS</span> <span style="font-size:11px;color:#64748b;margin-left:6px">Parametri clasici de sezonalitate anuală &amp; ciclu electoral</span></div>
    <div class="scr-filters">
      <div class="sf-grp"><label>Market ⓘ</label><select id="scrMarket"><option value="all">S&P 500 (All Companies)</option><option value="top50">S&P 500 — Top 50 Mega-Cap</option><option value="tech">S&P 500 — Information Technology</option><option value="fin">S&P 500 — Financials</option><option value="hc">S&P 500 — Health Care</option><option value="cons">S&P 500 — Consumer &amp; Retail</option><option value="ind">S&P 500 — Industrials &amp; Energy</option></select></div>
      <div class="sf-grp"><label>Start date ⓘ</label><input type="date" id="scrStartDate" value="2026-12-24"></div>
      <div class="sf-grp"><label>Examination period ⓘ</label><select id="scrYears"><option value="10">10 years</option><option value="15">15 years</option><option value="20" selected>20 years</option></select></div>
      <div class="sf-grp"><label>Time period ⓘ</label><select id="scrDays"><option value="1-30">1 - 30 days</option><option value="31-60">31 - 60 days</option><option value="61-90" selected>61 - 90 days</option><option value="91-120">91 - 120 days</option></select></div>
      <div class="sf-grp"><label>U.S. election cycle ⓘ</label><select id="scrCycle"><option value="all" selected>All years</option><option value="elec">Election years</option><option value="post">Post-election years</option><option value="mid">Midterm years</option><option value="pre">Pre-election years</option></select></div>
      <div class="sf-grp"><label>Filter win % ⓘ</label><select id="scrWinFilter" onchange="st.scrPage=1;renderScreenerTable()"><option value="0">---</option><option value="60">&gt;= 60%</option><option value="70">&gt;= 70%</option><option value="75">&gt;= 75%</option><option value="80">&gt;= 80%</option><option value="90">&gt;= 90%</option></select></div>
      <div class="sf-grp"><label>Direction ⓘ</label><div class="dir-radios"><label><input type="radio" name="scrDir" value="long" checked> Long</label><label><input type="radio" name="scrDir" value="short"> Short</label><button class="btn teal-solid" id="btnRunScr" onclick="toggleScreenerScan()">Scan Market</button></div></div>
    </div>
  </div>
  <div class="scr-alpha-bar">
    <span class="tag-al">ALPHA 4Y FILTERS</span>
    <span>Recency: <select id="scrAcRec"><option value="auto" selected>Auto (Quant 55%)</option><option value="on">Always ON</option><option value="off">Always OFF (1:1)</option></select></span>
    <span>Auto Vol: <select id="scrAcVol"><option value="on" selected>ON (Decay)</option><option value="off">OFF (1.0x)</option></select></span>
    <span>Min. Real Odds: <select id="scrOddsFilter" onchange="st.scrPage=1;renderScreenerTable()"><option value="0">---</option><option value="60">&gt;= 60%</option><option value="70">&gt;= 70%</option><option value="80">&gt;= 80%</option></select></span>
    <span style="color:#c7d2fe">|</span>
    <b style="color:#3730a3">4Y Cycles:</b>
    <label><input type="checkbox" id="scrC1" checked> C1(4Y)</label>
    <label><input type="checkbox" id="scrC2" checked> C2(8Y)</label>
    <label><input type="checkbox" id="scrC3" checked> C3(12Y)</label>
    <label><input type="checkbox" id="scrC4" checked> C4(16Y)</label>
    <label><input type="checkbox" id="scrC5" checked> C5(20Y)</label>
    <label><input type="checkbox" id="scrC6" checked> C6(24Y)</label>
  </div>
  <div class="scr-main">
    <div class="prog-bar" id="scrProgBar"><div class="prog-fill" id="scrProgFill"></div></div>
    <div class="scr-topbar">
      <div class="scr-count" id="scrCountLbl">Found 0 patterns</div>
      <div class="pg-btns">
        <button class="btn" onclick="changeScrPage(-1)">&lt;</button><span id="scrPageInfo" style="font-weight:600;padding:0 6px">Page 1</span><button class="btn" onclick="changeScrPage(1)">&gt;</button>
        <select id="scrPageSize" class="btn" onchange="st.scrPage=1;renderScreenerTable()"><option value="50">50</option><option value="100">100</option><option value="500" selected>All (500)</option></select>
        <button class="btn" onclick="exportScreenerCSV()">⬇ Export CSV</button>
        <button class="btn" onclick="saveDBFile()">💾 Save DB</button>
        <button class="btn" onclick="document.getElementById('dbFileIn').click()">📂 Load DB</button>
        <input type="file" id="dbFileIn" accept=".json" style="display:none" onchange="loadDBFile(this)">
      </div>
    </div>
    <div class="card"><div class="twrap" style="max-height:none"><table><thead><tr></tr></thead><tbody id="scrTBody"></tbody></table></div></div>
  </div>
</div>
`;
