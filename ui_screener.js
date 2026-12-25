(function(){
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const todayStr = `${yyyy}-${mm}-${dd}`;

  document.getElementById("screenerView").innerHTML = `
    <div class="scr-banner"><h2>Seasonality Screener</h2><p>Spot better seasonal opportunities faster across S&amp;P 500, STOXX Europe 600 &amp; FTSE All-World (by Market Cap) companies. It only takes one click.</p></div>
    <div class="scr-sx-wrap">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:4px">
        <div><span class="tag-sx">SEASONAX FILTERS</span> <span style="font-size:11px;color:#64748b;margin-left:6px">Parametri clasici de sezonalitate anuală &amp; ciclu electoral</span></div>
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;background:#f8fafc;border:1px solid #cbd5e1;padding:4px 8px;border-radius:5px">
          <span style="font-size:11px;font-weight:700;color:#334155">📁 Profiluri:</span>
          <select id="scrProfileSel" style="padding:3px 6px;border:1px solid #cbd5e1;border-radius:4px;font-size:11.5px;font-weight:600;min-width:145px" onchange="applyScreenerProfile(this.value)"><option value="">-- Alege profil --</option></select>
          <button class="btn" style="padding:3px 8px;background:#009bb0;color:#fff;border-color:#009bb0" onclick="saveCurrentProfile()">💾 Save Profile</button>
          <button class="btn" style="padding:3px 7px;color:#e0483e" onclick="deleteCurrentProfile()" title="Șterge profilul selectat">🗑</button>
          <button class="btn" id="btnGhSync" style="padding:3px 8px;border-color:#4f46e5;color:#4f46e5" onclick="setupGithubToken()" title="Conectează GitHub pentru sincronizare pe orice dispozitiv">🔑 Cloud Sync</button>
        </div>
      </div>
      <div class="scr-filters">
        <div class="sf-grp"><label>Market ⓘ</label><select id="scrMarket"><option value="sp500">🇺🇸 S&amp;P 500 (US Only • ~500)</option><option value="eu600">🇪🇺 STOXX Europe 600 (Europe)</option><option value="sp_eu" selected>🇺🇸🇪🇺 S&amp;P 500 + STOXX Europe 600</option><option value="ftse_all">🌍 FTSE All-World (Top 1500+ Global)</option><option value="ftse_intl">🌍 FTSE All-World (Ex-US / International)</option><option value="all">🇺🇸 US Top Market Cap (S&amp;P 500 + Large Cap)</option><option value="cached">⚡ Cached Only (&lt;24h • Instant)</option><option value="top50">S&P 500 — Top 50 Mega-Cap</option><option value="tech">S&P 500 — Information Technology</option><option value="fin">S&P 500 — Financials</option><option value="hc">S&P 500 — Health Care</option><option value="cons">S&P 500 — Consumer &amp; Retail</option><option value="ind">S&P 500 — Industrials &amp; Energy</option></select></div>
        <div class="sf-grp"><label>Start date ⓘ</label><input type="date" id="scrStartDate" value="${todayStr}"></div>
        <div class="sf-grp"><label>Examination period ⓘ</label><select id="scrYears"><option value="10">10 years</option><option value="15">15 years</option><option value="20">20 years</option><option value="25">25 years</option><option value="30" selected>30 years</option><option value="35">35 years</option><option value="40">40 years</option><option value="45">45 years</option><option value="50">50 years</option><option value="99">All years (Max)</option></select></div>
        <div class="sf-grp"><label>Time period ⓘ</label><select id="scrDays"><option value="1-30">1 - 30 days</option><option value="1-45" selected>1 - 45 days</option><option value="31-60">31 - 60 days</option><option value="61-90">61 - 90 days</option><option value="1-90">1 - 90 days</option><option value="91-120">91 - 120 days</option></select></div>
        <div class="sf-grp"><label>U.S. election cycle ⓘ</label><select id="scrCycle"><option value="all">All years</option><option value="elec">Election years</option><option value="post">Post-election years</option><option value="mid" selected>Midterm years</option><option value="pre">Pre-election years</option></select></div>
        <div class="sf-grp"><label>Filter win % ⓘ</label><select id="scrWinFilter" onchange="st.scrPage=1;renderScreenerTable()"><option value="0">---</option><option value="60">&gt;= 60%</option><option value="70">&gt;= 70%</option><option value="75">&gt;= 75%</option><option value="80">&gt;= 80%</option><option value="90">&gt;= 90%</option></select></div>
        <div class="sf-grp"><label>Direction ⓘ</label><div class="dir-radios"><label><input type="radio" name="scrDir" value="long" checked> Long</label><label><input type="radio" name="scrDir" value="short"> Short</label><button class="btn teal-solid" id="btnRunScr" onclick="toggleScreenerScan()">Scan Market</button></div></div>
      </div>
    </div>
    <div class="scr-alpha-bar">
      <span class="tag-al">ALPHA 4Y FILTERS</span>
      <span>Max Results: <select id="scrMaxCompanies" onchange="st.scrPage=1;renderScreenerTable()"><option value="50">Top 50</option><option value="100" selected>Top 100</option><option value="250">Top 250</option><option value="500">Top 500</option><option value="99999">All (Max)</option></select></span>
      <span>Min. Market Cap: <select id="scrMinMarketCap" onchange="st.scrPage=1;renderScreenerTable()"><option value="0">All</option><option value="5">&gt;= 5 B$</option><option value="10" selected>&gt;= 10 B$</option><option value="25">&gt;= 25 B$</option><option value="50">&gt;= 50 B$</option><option value="100">&gt;= 100 B$</option><option value="250">&gt;= 250 B$</option><option value="500">&gt;= 500 B$</option></select></span>
      <span>Max Target Div: <select id="scrMaxDivFilter" onchange="st.scrPage=1;renderScreenerTable()"><option value="9999">All</option><option value="15">&lt;= 15%</option><option value="25" selected>&lt;= 25%</option><option value="35">&lt;= 35%</option><option value="50">&lt;= 50%</option></select></span>
      <span>Min. [4Y] Hit %: <select id="scrHitFilter" onchange="st.scrPage=1;renderScreenerTable()"><option value="0">---</option><option value="50">&gt;= 50%</option><option value="60">&gt;= 60%</option><option value="70">&gt;= 70%</option><option value="75">&gt;= 75%</option><option value="80" selected>&gt;= 80%</option><option value="90">&gt;= 90%</option></select></span>
      <span>Data Source: <select id="scrDataSrc"><option value="auto">Stooq + TwelveData (Auto)</option><option value="stooq" selected>Stooq Only (Rapid • Nelimitat)</option><option value="td">TwelveData Only (API Key)</option></select></span>
      <span>Recency: <select id="scrAcRec"><option value="auto" selected>Auto (Quant 55%)</option><option value="on">Always ON</option><option value="off">Always OFF (1:1)</option></select></span>
      <span>Auto Vol: <select id="scrAcVol"><option value="on" selected>ON (Decay)</option><option value="off">OFF (1.0x)</option></select></span>
      <span>Min. Target Avg (%): <input type="number" id="scrMinTargetAvg" value="7" step="0.5" style="width:62px;padding:4px 6px;border:1px solid #c7d2fe;border-radius:4px;font-size:11.5px;font-weight:700;color:#0f766e;background:#fff" oninput="st.scrPage=1;renderScreenerTable()"></span>
      <span>Min. Real Odds: <select id="scrOddsFilter" onchange="st.scrPage=1;renderScreenerTable()"><option value="0">---</option><option value="60">&gt;= 60%</option><option value="70">&gt;= 70%</option><option value="80">&gt;= 80%</option></select></span>
      <span>Min. Cycles: <select id="scrMinCycles" onchange="st.scrPage=1;renderScreenerTable()"><option value="0">All (Min 2)</option><option value="3">&gt;= 3 cyc</option><option value="4">&gt;= 4 cyc</option><option value="5" selected>&gt;= 5 cyc</option><option value="6">&gt;= 6 cyc</option><option value="7">&gt;= 7 cyc</option><option value="8">&gt;= 8 cyc</option><option value="9">&gt;= 9 cyc</option><option value="10">&gt;= 10 cyc</option></select></span>
    </div>
    <div class="scr-main">
      <div class="prog-bar" id="scrProgBar"><div class="prog-fill" id="scrProgFill"></div></div>
      <div class="scr-topbar">
        <div class="scr-count" id="scrCountLbl">Alege filtrele și apasă Scan Market</div>
        <div class="pg-btns">
          <button class="btn" onclick="changeScrPage(-1)">&lt;</button>
          <span id="scrPageInfo" style="font-weight:600;padding:0 6px">Page 1</span>
          <button class="btn" onclick="changeScrPage(1)">&gt;</button>
          <select id="scrPageSize" class="btn" onchange="st.scrPage=1;renderScreenerTable()">
            <option value="50">50</option>
            <option value="100" selected>100</option>
            <option value="500">All (500)</option>
            <option value="2000">All (2000)</option>
          </select>
          <button class="btn" onclick="exportScreenerCSV()">⬇ Export CSV</button>
        </div>
      </div>
      <div class="card"><div class="twrap" style="max-height:none"><table><thead><tr></tr></thead><tbody id="scrTBody"></tbody></table></div></div>
    </div>
  `;
})();
