document.getElementById("screenerView").innerHTML = `
  <div class="scr-banner">
    <h2>Seasonality Screener</h2>
    <p>Spot better seasonal opportunities faster across S&amp;P 500, STOXX Europe 600 &amp; FTSE All-World (by Market Cap) companies. It only takes one click.</p>
  </div>

  <div class="scr-sx-wrap">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;flex-wrap:wrap;gap:6px">
      <div style="display:flex;align-items:center;gap:8px">
        <span class="tag-sx">SEASONAX FILTERS</span>
        <span style="font-size:11px;color:#64748b">Parametri clasici de sezonalitate anuală &amp; ciclu electoral</span>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        <b style="font-size:11px;color:#334155">📁 Profiluri:</b>
        <select id="scrProfileSel" onchange="applyScreenerProfile(this.value)" style="padding:3px 7px;border:1px solid #cbd5e1;border-radius:4px;font-size:11.5px;font-weight:600;color:#0f172a;background:#f8fafc;min-width:170px">
          <option value="">-- Alege profil --</option>
        </select>
        <button class="btn teal-solid" style="padding:3px 9px;font-size:11px" onclick="saveCurrentProfile()" title="Salvează setările curente ca profil">💾 Save Profile</button>
        <button class="btn" style="padding:3px 7px;font-size:11px;color:#e0483e" onclick="deleteCurrentProfile()" title="Șterge profilul selectat">🗑</button>
        <button class="btn" id="btnGhSync" style="padding:3px 8px;font-size:11px" onclick="setupGithubToken()" title="Sincronizare automată pe GitHub între toate dispozitivele">☁️ Cloud Sync</button>
      </div>
    </div>
    <div class="scr-filters">
      <div class="sf-grp">
        <label>Market ⓘ</label>
        <select id="scrMarket" onchange="runScreener(false)">
          <option value="sp_eu" selected>🇺🇸🇪🇺 S&amp;P 500 + STOXX Europe 600</option>
          <option value="all">🇺🇸 S&amp;P 500 (All ~500 Companies)</option>
          <option value="eu600">🇪🇺 STOXX Europe 600 (~600 Companies)</option>
          <option value="ftse_all">🌍 FTSE All-World + S&amp;P 500 + EU600</option>
          <option value="ftse_intl">🌐 FTSE International (Europe, Asia, UK, Japan)</option>
          <option value="top50">🇺🇸 S&amp;P 500 Top 50 Mega-Cap</option>
          <option value="tech">🇺🇸 Information Technology</option>
          <option value="fin">🇺🇸 Financials</option>
          <option value="hc">🇺🇸 Health Care</option>
          <option value="cons">🇺🇸 Consumer Discretionary &amp; Staples</option>
          <option value="ind">🇺🇸 Industrials &amp; Energy</option>
          <option value="cached">⚡ All Cached Symbols in DB</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Start date ⓘ</label>
        <input type="date" id="scrStartDate" value="2026-12-26" onchange="runScreener(false)">
      </div>
      <div class="sf-grp">
        <label>Examination period ⓘ</label>
        <select id="scrYears" onchange="runScreener(false)">
          <option value="10">10 years</option><option value="15">15 years</option>
          <option value="20">20 years</option><option value="25">25 years</option><option value="30" selected>30 years</option>
          <option value="40">40 years</option><option value="99">Max available (50Y)</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Time period ⓘ</label>
        <select id="scrDays" onchange="runScreener(false)">
          <option value="1-45" selected>1 - 45 days</option>
          <option value="1-60">1 - 60 days</option>
          <option value="1-90">1 - 90 days</option>
          <option value="1-120">1 - 120 days</option>
          <option value="15-30">15 - 30 days</option>
          <option value="30-60">30 - 60 days</option>
          <option value="45-90">45 - 90 days</option>
          <option value="60-120">60 - 120 days</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>U.S. election cycle ⓘ</label>
        <select id="scrCycle" onchange="runScreener(false)">
          <option value="all">All</option>
          <option value="elec">Election years (2024, 2020, 2016...)</option>
          <option value="post">Post-election years (2025, 2021, 2017...)</option>
          <option value="mid" selected>Midterm years (2026, 2022, 2018...)</option>
          <option value="pre">Pre-election years (2023, 2019, 2015...)</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Filter win % ⓘ</label>
        <select id="scrWinFilter" onchange="renderScreenerTable()">
          <option value="0" selected>---</option>
          <option value="60">&gt;= 60%</option><option value="70">&gt;= 70%</option>
          <option value="75">&gt;= 75%</option><option value="80">&gt;= 80%</option><option value="90">&gt;= 90%</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Direction ⓘ</label>
        <div class="dir-radios">
          <label><input type="radio" name="scrDir" value="long" checked onchange="runScreener(false)"> Long</label>
          <label><input type="radio" name="scrDir" value="short" onchange="runScreener(false)"> Short</label>
          <button class="btn teal-solid" id="btnRunScr" onclick="toggleScreenerScan()">Scan Market</button>
        </div>
      </div>
    </div>
  </div>

  <div class="scr-alpha-bar">
    <span class="tag-al">ALPHA 4Y FILTERS</span>
    <span><b>Max Results:</b>
      <select id="scrMaxResults" onchange="renderScreenerTable()">
        <option value="50">Top 50</option>
        <option value="100" selected>Top 100</option>
        <option value="250">Top 250</option>
        <option value="500">Top 500</option>
        <option value="9999">Toate</option>
      </select>
    </span>
    <span><b>Min. Market Cap:</b>
      <select id="scrMinMarketCap" onchange="renderScreenerTable()">
        <option value="0">Toate</option>
        <option value="1">&gt;= 1 B$</option>
        <option value="5">&gt;= 5 B$</option>
        <option value="10">&gt;= 10 B$</option>
        <option value="25">&gt;= 25 B$</option>
        <option value="50" selected>&gt;= 50 B$</option>
        <option value="100">&gt;= 100 B$</option>
        <option value="250">&gt;= 250 B$</option>
        <option value="500">&gt;= 500 B$</option>
      </select>
    </span>
    <span><b>Max Target Div %:</b>
      <select id="scrMaxDivPct" onchange="renderScreenerTable()">
        <option value="999">Toate</option>
        <option value="15">&lt;= 15%</option>
        <option value="20">&lt;= 20%</option>
        <option value="25" selected>&lt;= 25%</option>
        <option value="30">&lt;= 30%</option>
        <option value="40">&lt;= 40%</option>
        <option value="50">&lt;= 50%</option>
      </select>
    </span>
    <span><b>Min. [4Y] Hit %:</b>
      <select id="scrMin4yHit" onchange="renderScreenerTable()">
        <option value="0">---</option>
        <option value="50">&gt;= 50%</option>
        <option value="60">&gt;= 60%</option>
        <option value="70">&gt;= 70%</option>
        <option value="80" selected>&gt;= 80%</option>
        <option value="85">&gt;= 85%</option>
        <option value="90">&gt;= 90%</option>
      </select>
    </span>
    <span><b>Data Source:</b>
      <select id="scrDataSrc">
        <option value="stooq" selected>Stooq Only (Rapid • Nelimitat)</option>
        <option value="auto">Auto (Yahoo + Stooq + TwelveData)</option>
        <option value="twelvedata">TwelveData Only (800/zi)</option>
      </select>
    </span>
    <span><b>Recency:</b>
      <select id="scrAcRec" onchange="runScreener(false)">
        <option value="auto" selected>Auto (Quant 55%)</option>
        <option value="on">Forced ON</option>
        <option value="off">OFF (Equal)</option>
      </select>
    </span>
    <span><b>Auto Vol:</b>
      <select id="scrAcVol" onchange="runScreener(false)">
        <option value="on" selected>ON (Decay)</option>
        <option value="off">OFF (1.0x)</option>
      </select>
    </span>
    <span><b>Min. Target Avg (%):</b>
      <input type="number" id="scrMinTargetAvg" value="7" step="0.5" min="-50" max="200" onchange="renderScreenerTable()" oninput="renderScreenerTable()" style="width:62px;padding:3px 6px;border:1px solid #c7d2fe;border-radius:4px;font-size:11.5px;font-weight:700;color:#0f766e">
    </span>
    <span><b>Min. Real Odds:</b>
      <select id="scrOddsFilter" onchange="renderScreenerTable()">
        <option value="0" selected>---</option>
        <option value="55">&gt;= 55%</option>
        <option value="60">&gt;= 60%</option>
        <option value="65">&gt;= 65%</option>
        <option value="70">&gt;= 70%</option>
        <option value="75">&gt;= 75%</option>
      </select>
    </span>
    <span><b>Min. Cycles:</b>
      <select id="scrMinCycles" onchange="renderScreenerTable()">
        <option value="2">&gt;= 2 cyc</option>
        <option value="3">&gt;= 3 cyc</option>
        <option value="4">&gt;= 4 cyc</option>
        <option value="5" selected>&gt;= 5 cyc</option>
        <option value="6">&gt;= 6 cyc</option>
        <option value="7">&gt;= 7 cyc</option>
      </select>
    </span>
  </div>

  <div class="scr-main">
    <div class="prog-bar" id="scrProgBar"><div class="prog-fill" id="scrProgFill"></div></div>
    <div class="scr-topbar">
      <div class="scr-count" id="scrCountLbl">Pregătesc scanarea pieței...</div>
      <div class="pg-btns">
        <button class="btn" onclick="scrPrevPage()">&lt;</button>
        <span id="scrPageLbl" style="font-weight:600;padding:0 6px">Page 1 of 1</span>
        <button class="btn" onclick="scrNextPage()">&gt;</button>
        <select id="scrPerPage" class="btn" onchange="st.scrPage=1;renderScreenerTable()">
          <option value="25">25</option><option value="50">50</option><option value="100" selected>100</option>
        </select>
        <button class="btn" onclick="exportScreenerCSV()">⬇ Export CSV</button>
      </div>
    </div>
    <div class="card" style="padding:0">
      <div class="twrap" style="max-height:680px">
        <table>
          <thead>
            <tr>
              <th style="text-align:center">Rank</th>
              <th style="text-align:left;cursor:pointer" onclick="sortScr('sym')">Symbol</th>
              <th style="text-align:left;cursor:pointer" onclick="sortScr('name')">Instrument</th>
              <th style="cursor:pointer" onclick="sortScr('marketCapB')" title="Capitalizarea de piață în miliarde USD">Market Cap</th>
              <th class="th-sx" style="cursor:pointer" onclick="sortScr('avgRet')">Average return</th>
              <th class="th-al" style="cursor:pointer" onclick="sortScr('quantRet')">[4Y] Alpha Target</th>
              <th class="th-al" style="cursor:pointer" onclick="sortScr('divPct')" title="Diferența procentuală relativă între Average return (SX) și [4Y] Alpha Target">Target Div %</th>
              <th class="th-al" style="cursor:pointer" onclick="sortScr('qHitRate')" title="Procentul anilor în care prețul a atins cel puțin 75% din [4Y] Alpha Target">
                [4Y] Hit %
              </th>
              <th class="th-al" style="cursor:pointer;background:#ccfbf1;color:#0f766e" onclick="sortScr('avgTarget')" title="Media aritmetică dintre Average return (SX) și [4Y] Alpha Target">Target Avg</th>
              <th class="th-al" style="cursor:pointer" onclick="sortScr('rOdds')">[4Y] Real Odds</th>
              <th class="th-al" style="cursor:pointer" onclick="sortScr('volFactor')">[4Y] Vol. Factor</th>
              <th style="cursor:pointer" onclick="sortScr('months')">Months</th>
              <th style="cursor:pointer" onclick="sortScr('cnt')">Cycles</th>
              <th class="th-al" style="cursor:pointer;background:#e0f2fe;color:#0369a1" onclick="sortScr('targetPriceUsd')" title="Prețul țintă estimat în USD și EUR pe baza Target Avg și a cursului EUR/USD">Target Price ($ / €)</th>
              <th class="th-sx" style="cursor:pointer" onclick="sortScr('annRet')">Annualized return</th>
              <th class="th-sx" style="cursor:pointer" onclick="sortScr('winPct')">Win %</th>
              <th class="th-sx" style="cursor:pointer" onclick="sortScr('wins')">Wins</th>
              <th style="cursor:pointer" onclick="sortScr('sDoy')">Start date</th>
              <th style="cursor:pointer" onclick="sortScr('eDoy')">End date</th>
              <th style="cursor:pointer" onclick="sortScr('days')">Days</th>
            </tr>
          </thead>
          <tbody id="scrTBody"></tbody>
        </table>
      </div>
    </div>
  </div>
`;
