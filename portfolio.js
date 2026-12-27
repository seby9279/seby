const PORTF_LS_KEY = "seasonax_portfolio_v1";

function getPortfolioState(){
  const def = {
    budgetEur: 30000,
    maxSlots: 20,
    taxFreeEur: 2000,
    autoClose: true,
    open: [],
    closed: []
  };
  try{
    const saved = JSON.parse(localStorage.getItem(PORTF_LS_KEY) || "null");
    if(saved && typeof saved === "object"){
      return Object.assign(def, saved, {
        autoClose: saved.autoClose !== undefined ? !!saved.autoClose : true,
        open: Array.isArray(saved.open) ? saved.open : [],
        closed: Array.isArray(saved.closed) ? saved.closed : []
      });
    }
  }catch(e){}
  return def;
}

function savePortfolioState(ps){
  try{
    localStorage.setItem(PORTF_LS_KEY, JSON.stringify(ps));
  }catch(e){}
  updatePortfolioTabBadge();
}

function runAutoCloseCheck(){
  const ps = getPortfolioState();
  if(!ps.autoClose || !ps.open.length) return 0;

  const todayIso = new Date().toISOString().slice(0, 10);
  const remainingOpen = [];
  let autoClosedCount = 0;

  ps.open.forEach(p => {
    const curEur = getLivePriceEurForSym(p.sym) || 0;
    const isTpHit = p.targetPriceEur > 0 && curEur > 0 && (
      p.dir === "short" ? curEur <= p.targetPriceEur : curEur >= p.targetPriceEur
    );
    const isExpired = p.endDate && p.endDate <= todayIso;

    if(isTpHit || isExpired){
      const exitPriceEur = isTpHit
        ? Number(p.targetPriceEur)
        : (curEur > 0 ? Number(curEur.toFixed(4)) : Number(p.entryPriceEur || 0));
      const sign = p.dir === "short" ? -1 : 1;
      const retPct = p.entryPriceEur > 0 && exitPriceEur > 0
        ? (((exitPriceEur - p.entryPriceEur) / p.entryPriceEur) * 100 * sign)
        : 0;
      const pnlEur = (p.investedEur || 0) * (retPct / 100);
      const reason = isTpHit ? "⚡ Auto-TP atins" : "⚡ Auto-End Date";

      ps.closed.unshift({
        ...p,
        exitDate: todayIso,
        exitPriceEur,
        retPct,
        pnlEur,
        reason
      });
      autoClosedCount++;
    } else {
      remainingOpen.push(p);
    }
  });

  if(autoClosedCount > 0){
    ps.open = remainingOpen;
    savePortfolioState(ps);
    const badge = document.getElementById("statusBadge");
    if(badge){
      badge.style.background = "#dcfce7";
      badge.style.color = "#166534";
      badge.textContent = `⚡ Auto-Close: ${autoClosedCount} poziții închise automat (TP / End Date)!`;
    }
  }
  return autoClosedCount;
}

function updatePortfolioTabBadge(){
  const tab = document.getElementById("tabPortfolio");
  if(!tab) return;
  const ps = getPortfolioState();
  const todayIso = new Date().toISOString().slice(0, 10);
  const dueCnt = ps.open.filter(p => p.endDate && p.endDate <= todayIso).length;
  tab.innerHTML = `💼 Portfolio (${ps.open.length}/${ps.maxSlots})` +
    (dueCnt > 0 ? ` <span style="background:#e0483e;color:#fff;font-size:10px;padding:1px 5px;border-radius:10px;font-weight:800">${dueCnt} EXIT</span>` : "");
}

function doyToNextIsoDate(eDoy, sDoy){
  const now = new Date();
  const curYr = now.getFullYear();
  const todayDoy = typeof dateToDoy === "function" ? dateToDoy(curYr, now.getMonth() + 1, now.getDate()) : 0;
  let targetYr = curYr;
  if(eDoy < todayDoy - 5) targetYr = curYr + 1;
  if(sDoy !== undefined && eDoy < sDoy && todayDoy >= sDoy) targetYr = curYr + 1;

  let rem = ((eDoy % 365) + 365) % 365;
  let m = 0;
  const md = [31,28,31,30,31,30,31,31,30,31,30,31];
  while(m < 11 && rem >= md[m]){ rem -= md[m]; m++; }
  return targetYr + "-" + String(m + 1).padStart(2, "0") + "-" + String(rem + 1).padStart(2, "0");
}

function getLivePriceEurForSym(sym){
  if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand(sym);
  const pack = (typeof st !== "undefined" && st.cache) ? st.cache[sym] : null;
  const usd = typeof getLatestCloseFromPack === "function" ? getLatestCloseFromPack(pack) : 0;
  const rate = typeof getUsdToEurRate === "function" ? getUsdToEurRate() : 0.92;
  return usd > 0 ? (usd * rate) : 0;
}

function quickAddToPortfolioFromScreener(sym, name, dir, sDoy, eDoy, entryEur, targetEur, avgTargetPct, hitPct){
  const ps = getPortfolioState();
  const slotEur = Math.round((ps.budgetEur / Math.max(1, ps.maxSlots)) * 100) / 100;
  const todayIso = new Date().toISOString().slice(0, 10);
  const endIso = doyToNextIsoDate(eDoy, sDoy);

  const curEur = entryEur > 0 ? entryEur : getLivePriceEurForSym(sym);
  const mult = dir === "short" ? (1 - avgTargetPct / 100) : (1 + avgTargetPct / 100);
  const tpEur = targetEur > 0 ? targetEur : (curEur > 0 ? curEur * mult : 0);

  if(ps.open.some(p => p.sym === sym)){
    if(!confirm(`${sym} este deja în portofoliul activ. Adaugi încă o tranșă?`)) return;
  }

  ps.open.unshift({
    id: "pos_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
    sym,
    name: name || sym,
    dir: dir || "long",
    investedEur: slotEur,
    entryDate: todayIso,
    endDate: endIso,
    entryPriceEur: Number(curEur.toFixed(4)),
    targetPriceEur: Number(tpEur.toFixed(4)),
    targetPct: Number((avgTargetPct || 0).toFixed(2)),
    hitPct: Math.round(hitPct || 0),
    sDoy,
    eDoy
  });

  savePortfolioState(ps);
  const badge = document.getElementById("statusBadge");
  if(badge){
    badge.style.background = "#dcfce7";
    badge.style.color = "#166534";
    badge.textContent = `✅ Adăugat ${sym} (${slotEur.toFixed(0)} €) în Portfolio!`;
  }
  if(document.getElementById("portfolioView")?.style.display !== "none"){
    renderPortfolioView();
  }
}

function quickAddCurrentChartToPortfolio(){
  if(typeof st === "undefined" || !st.sym) return;
  const name = document.getElementById("tN")?.textContent?.trim() || st.sym;
  const lastUsd = typeof getChartLatestPriceUsd === "function" ? getChartLatestPriceUsd() : 0;
  const rate = typeof getChartUsdToEurRate === "function" ? getChartUsdToEurRate() : 0.92;
  const curEur = lastUsd * rate;

  const pctTxt = document.getElementById("recAvgPct")?.textContent || "0";
  const m = pctTxt.match(/([+-]?\d+(\.\d+)?)%/);
  const avgTargetPct = m ? parseFloat(m[1]) : 8;
  const mult = st.dir === "short" ? (1 - avgTargetPct / 100) : (1 + avgTargetPct / 100);
  const tpEur = curEur * mult;

  quickAddToPortfolioFromScreener(st.sym, name, st.dir, st.sDoy, st.eDoy, curEur, tpEur, avgTargetPct, 85);
}

function updatePortfolioSettings(){
  const ps = getPortfolioState();
  const b = parseFloat(document.getElementById("pfBudgetInp")?.value || "30000");
  const s = parseInt(document.getElementById("pfSlotsInp")?.value || "20", 10);
  const tf = parseFloat(document.getElementById("pfTaxFreeInp")?.value || "2000");
  const ac = document.getElementById("pfAutoCloseChk");
  if(b > 0) ps.budgetEur = b;
  if(s >= 1 && s <= 100) ps.maxSlots = s;
  if(tf >= 0) ps.taxFreeEur = tf;
  if(ac) ps.autoClose = !!ac.checked;
  savePortfolioState(ps);
  renderPortfolioView();
}

function addManualPortfolioPos(){
  const sym = (document.getElementById("pfNewSym")?.value || "").trim().toUpperCase();
  if(!sym){ alert("Introdu simbolul (ex: AAPL, NVDA, SAP.DE)"); return; }
  const dir = document.getElementById("pfNewDir")?.value || "long";
  const ps = getPortfolioState();
  const defAmt = Math.round((ps.budgetEur / Math.max(1, ps.maxSlots)) * 100) / 100;
  const amt = parseFloat(document.getElementById("pfNewAmt")?.value || String(defAmt)) || defAmt;
  const entryP = parseFloat(document.getElementById("pfNewEntryP")?.value || "0") || getLivePriceEurForSym(sym);
  const tpP = parseFloat(document.getElementById("pfNewTpP")?.value || "0");
  const endDt = document.getElementById("pfNewEndDt")?.value || new Date(Date.now() + 45*86400000).toISOString().slice(0,10);

  ps.open.unshift({
    id: "pos_" + Date.now(),
    sym,
    name: sym,
    dir,
    investedEur: amt,
    entryDate: new Date().toISOString().slice(0, 10),
    endDate: endDt,
    entryPriceEur: entryP,
    targetPriceEur: tpP,
    targetPct: entryP > 0 && tpP > 0 ? (((tpP - entryP) / entryP) * 100 * (dir === "short" ? -1 : 1)) : 0,
    hitPct: 0
  });
  savePortfolioState(ps);
  renderPortfolioView();
}

function editOpenPosition(posId){
  const ps = getPortfolioState();
  const pos = ps.open.find(p => p.id === posId);
  if(!pos) return;

  const amtStr = prompt(`Sumă investită în EUR pentru ${pos.sym}:`, String(pos.investedEur));
  if(amtStr === null) return;
  const entryStr = prompt(`Preț real de intrare în EUR (finanzen.net zero):`, String(pos.entryPriceEur));
  if(entryStr === null) return;
  const tpStr = prompt(`Preț Target TP în EUR:`, String(pos.targetPriceEur));
  if(tpStr === null) return;
  const endStr = prompt(`End Date (YYYY-MM-DD):`, String(pos.endDate));
  if(endStr === null) return;

  const newAmt = parseFloat(amtStr.replace(",", "."));
  const newEntry = parseFloat(entryStr.replace(",", "."));
  const newTp = parseFloat(tpStr.replace(",", "."));
  if(!isNaN(newAmt) && newAmt > 0) pos.investedEur = newAmt;
  if(!isNaN(newEntry) && newEntry > 0) pos.entryPriceEur = newEntry;
  if(!isNaN(newTp) && newTp >= 0) pos.targetPriceEur = newTp;
  if(/^\d{4}-\d{2}-\d{2}$/.test(endStr.trim())) pos.endDate = endStr.trim();

  savePortfolioState(ps);
  renderPortfolioView();
}

function editClosedPosition(posId){
  const ps = getPortfolioState();
  const c = ps.closed.find(p => p.id === posId);
  if(!c) return;

  const entryStr = prompt(`Preț real de intrare în EUR (${c.sym}):`, String(c.entryPriceEur));
  if(entryStr === null) return;
  const exitStr = prompt(`Preț real de vânzare în EUR (${c.sym}):`, String(c.exitPriceEur));
  if(exitStr === null) return;

  const newEntry = parseFloat(entryStr.replace(",", "."));
  const newExit = parseFloat(exitStr.replace(",", "."));
  if(!isNaN(newEntry) && newEntry > 0) c.entryPriceEur = newEntry;
  if(!isNaN(newExit) && newExit > 0) c.exitPriceEur = newExit;

  const sign = c.dir === "short" ? -1 : 1;
  c.retPct = c.entryPriceEur > 0 ? (((c.exitPriceEur - c.entryPriceEur) / c.entryPriceEur) * 100 * sign) : 0;
  c.pnlEur = c.investedEur * (c.retPct / 100);

  savePortfolioState(ps);
  renderPortfolioView();
}

function closePortfolioPosition(posId){
  const ps = getPortfolioState();
  const idx = ps.open.findIndex(p => p.id === posId);
  if(idx === -1) return;
  const pos = ps.open[idx];
  const liveEur = getLivePriceEurForSym(pos.sym) || pos.entryPriceEur || 0;

  const exitStr = prompt(
    `Preț de vânzare în EUR pentru ${pos.sym} (Intrare: ${pos.entryPriceEur.toFixed(2)} € • Target: ${pos.targetPriceEur.toFixed(2)} €):`,
    liveEur > 0 ? liveEur.toFixed(2) : ""
  );
  if(exitStr === null) return;
  const exitPriceEur = parseFloat(exitStr.replace(",", "."));
  if(isNaN(exitPriceEur) || exitPriceEur <= 0){ alert("Preț invalid."); return; }

  const reason = prompt("Motiv închidere (ex: TP atins, End date, Stop-Loss):", exitPriceEur >= pos.targetPriceEur && pos.dir === "long" ? "TP atins" : "End date") || "Manual";

  const sign = pos.dir === "short" ? -1 : 1;
  const retPct = pos.entryPriceEur > 0 ? (((exitPriceEur - pos.entryPriceEur) / pos.entryPriceEur) * 100 * sign) : 0;
  const pnlEur = pos.investedEur * (retPct / 100);

  ps.closed.unshift({
    ...pos,
    exitDate: new Date().toISOString().slice(0, 10),
    exitPriceEur,
    retPct,
    pnlEur,
    reason
  });
  ps.open.splice(idx, 1);
  savePortfolioState(ps);
  renderPortfolioView();
}

function deleteOpenPosition(posId){
  if(!confirm("Ștergi această poziție din listă fără a o înregistra în istoric?")) return;
  const ps = getPortfolioState();
  ps.open = ps.open.filter(p => p.id !== posId);
  savePortfolioState(ps);
  renderPortfolioView();
}

function deleteClosedPosition(posId){
  const ps = getPortfolioState();
  ps.closed = ps.closed.filter(p => p.id !== posId);
  savePortfolioState(ps);
  renderPortfolioView();
}

function expPortfolioCSV(){
  const ps = getPortfolioState();
  const rows = [
    ["Status","Symbol","Direction","Invested EUR","Entry Date","End/Exit Date","Entry EUR","Target/Exit EUR","P&L %","P&L EUR","Note"].join(","),
    ...ps.open.map(p => ["OPEN", p.sym, p.dir.toUpperCase(), p.investedEur.toFixed(2), p.entryDate, p.endDate, p.entryPriceEur.toFixed(2), p.targetPriceEur.toFixed(2), p.targetPct.toFixed(2)+"%", "", "Activ"].join(",")),
    ...ps.closed.map(c => ["CLOSED", c.sym, c.dir.toUpperCase(), c.investedEur.toFixed(2), c.entryDate, c.exitDate, c.entryPriceEur.toFixed(2), c.exitPriceEur.toFixed(2), c.retPct.toFixed(2)+"%", c.pnlEur.toFixed(2), `"${c.reason}"`].join(","))
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
  a.download = "seasonax_portfolio_30k.csv";
  a.click();
}

function renderPortfolioView(){
  const el = document.getElementById("portfolioView");
  if(!el) return;

  runAutoCloseCheck();
  const ps = getPortfolioState();
  const slotSizeEur = ps.budgetEur / Math.max(1, ps.maxSlots);
  const investedTotal = ps.open.reduce((a, b) => a + (Number(b.investedEur) || 0), 0);
  const freeCash = Math.max(0, ps.budgetEur - investedTotal);
  const freeSlots = Math.max(0, ps.maxSlots - ps.open.length);
  const todayIso = new Date().toISOString().slice(0, 10);

  let unrealizedPnl = 0;
  let dueCount = 0;
  let tpHitCount = 0;

  const enrichedOpen = ps.open.map(p => {
    const curEur = getLivePriceEurForSym(p.sym) || p.entryPriceEur || 0;
    const sign = p.dir === "short" ? -1 : 1;
    const curPct = (p.entryPriceEur > 0 && curEur > 0)
      ? (((curEur - p.entryPriceEur) / p.entryPriceEur) * 100 * sign)
      : 0;
    const curPnl = (p.investedEur || 0) * (curPct / 100);
    unrealizedPnl += curPnl;

    const isExpired = p.endDate && p.endDate <= todayIso;
    const isTpHit = p.targetPriceEur > 0 && curEur > 0 && (p.dir === "long" ? curEur >= p.targetPriceEur : curEur <= p.targetPriceEur);
    if(isExpired) dueCount++;
    if(isTpHit) tpHitCount++;

    const daysLeft = p.endDate ? Math.ceil((new Date(p.endDate) - new Date(todayIso)) / 86400000) : null;
    return { ...p, curEur, curPct, curPnl, isExpired, isTpHit, daysLeft };
  });

  const realizedPnl = ps.closed.reduce((a, b) => a + (Number(b.pnlEur) || 0), 0);
  const taxableGain = Math.max(0, realizedPnl - ps.taxFreeEur);
  const estTaxDe = taxableGain * 0.26375;
  const netRealizedPnl = realizedPnl - estTaxDe;
  const winTrades = ps.closed.filter(c => c.pnlEur > 0).length;
  const closedWinRate = ps.closed.length ? Math.round((winTrades / ps.closed.length) * 100) : 0;

  el.innerHTML = `
  <div class="scr-banner" style="background:linear-gradient(90deg,#0f766e,#009bb0)">
    <h2>💼 Portfolio &amp; Position Manager (finanzen.net zero • ${ps.maxSlots} Slots × ${(100/Math.max(1,ps.maxSlots)).toFixed(1)}%)</h2>
    <p>Închidere automată la Target Price sau End Date + calcul taxe Germania (${ps.taxFreeEur.toFixed(0)} € scutire anuală).</p>
  </div>

  <div class="scr-sx-wrap" style="border-left-color:#0f766e">
    <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:end;justify-content:space-between">
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">
        <div class="sf-grp" style="width:125px">
          <label>Buget Total (€)</label>
          <input type="number" id="pfBudgetInp" value="${ps.budgetEur}" step="500" onchange="updatePortfolioSettings()">
        </div>
        <div class="sf-grp" style="width:105px">
          <label>Nr. Poziții (Slots)</label>
          <input type="number" id="pfSlotsInp" value="${ps.maxSlots}" min="1" max="100" onchange="updatePortfolioSettings()">
        </div>
        <div class="sf-grp" style="width:135px">
          <label>Scutire Taxe DE (€/an)</label>
          <input type="number" id="pfTaxFreeInp" value="${ps.taxFreeEur}" step="500" onchange="updatePortfolioSettings()">
        </div>
        <div style="background:#f0fdfa;border:1px solid #99f6e4;padding:6px 10px;border-radius:5px;font-size:11.5px;color:#0f766e;font-weight:700">
          Alocare (${(100/Math.max(1,ps.maxSlots)).toFixed(1)}%): ${slotSizeEur.toFixed(0)} €
        </div>
        <label style="display:inline-flex;align-items:center;gap:5px;background:#eef2ff;border:1px solid #c7d2fe;padding:6px 10px;border-radius:5px;font-size:11.5px;color:#3730a3;font-weight:700;cursor:pointer">
          <input type="checkbox" id="pfAutoCloseChk" ${ps.autoClose ? "checked" : ""} onchange="updatePortfolioSettings()" style="accent-color:#4f46e5;cursor:pointer">
          ⚡ Auto-Close la TP / End Date
        </label>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:end;background:#f8fafc;padding:7px 10px;border:1px solid #cbd5e1;border-radius:6px">
        <div class="sf-grp" style="width:90px"><label>Symbol</label><input id="pfNewSym" placeholder="ex: NVDA"></div>
        <div class="sf-grp" style="width:80px"><label>Dir</label><select id="pfNewDir"><option value="long">LONG</option><option value="short">SHORT</option></select></div>
        <div class="sf-grp" style="width:85px"><label>Sumă (€)</label><input type="number" id="pfNewAmt" value="${slotSizeEur.toFixed(0)}"></div>
        <div class="sf-grp" style="width:85px"><label>Intrare (€)</label><input type="number" id="pfNewEntryP" step="0.01" placeholder="Auto"></div>
        <div class="sf-grp" style="width:85px"><label>Target (€)</label><input type="number" id="pfNewTpP" step="0.01" placeholder="TP €"></div>
        <div class="sf-grp" style="width:125px"><label>End Date</label><input type="date" id="pfNewEndDt"></div>
        <button class="btn teal-solid" style="height:30px" onclick="addManualPortfolioPos()">+ Adaugă</button>
      </div>
    </div>
  </div>

  <div class="scr-main">
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:12px">
      <div class="card">
        <div style="font-size:11px;color:#64748b;font-weight:700">SLOTURI OCUPATE / LIBERE</div>
        <div style="font-size:20px;font-weight:800;color:#0f172a;margin:3px 0">${ps.open.length} / ${ps.maxSlots} <span style="font-size:12px;color:#009bb0">(${freeSlots} libere)</span></div>
        <div style="font-size:11px;color:#475569">Investit: <b>${investedTotal.toFixed(0)} €</b> • Cash: <b style="color:#166534">${freeCash.toFixed(0)} €</b></div>
      </div>
      <div class="card">
        <div style="font-size:11px;color:#64748b;font-weight:700">P&amp;L DESCHIS (ESTIMAT DB)</div>
        <div style="font-size:20px;font-weight:800;color:${unrealizedPnl>=0?"#009bb0":"#e0483e"};margin:3px 0">${(unrealizedPnl>=0?"+":"")+unrealizedPnl.toFixed(2)} €</div>
        <div style="font-size:11px;color:#475569">TP Atins: <b style="color:#166534">${tpHitCount}</b> • Expirate: <b style="color:#e0483e">${dueCount}</b></div>
      </div>
      <div class="card">
        <div style="font-size:11px;color:#64748b;font-weight:700">PROFIT REALIZAT (BRUT / NET DE)</div>
        <div style="font-size:20px;font-weight:800;color:${realizedPnl>=0?"#0f766e":"#e0483e"};margin:3px 0">${(realizedPnl>=0?"+":"")+realizedPnl.toFixed(2)} € <span style="font-size:12px;color:#64748b">(Net: ${netRealizedPnl.toFixed(2)} €)</span></div>
        <div style="font-size:11px;color:#475569">Scutire rămasă: <b>${Math.max(0, ps.taxFreeEur - Math.max(0, realizedPnl)).toFixed(0)} €</b> • Taxă est.: <b>${estTaxDe.toFixed(2)} €</b></div>
      </div>
      <div class="card">
        <div style="font-size:11px;color:#64748b;font-weight:700">ISTORIC TRANZACȚII ÎNCHISE</div>
        <div style="font-size:20px;font-weight:800;color:#4f46e5;margin:3px 0">${ps.closed.length} trades <span style="font-size:12px">(${closedWinRate}% Win)</span></div>
        <div style="font-size:11px;color:#475569"><button class="btn" style="padding:2px 8px;font-size:11px" onclick="expPortfolioCSV()">⬇ Export Jurnal CSV</button></div>
      </div>
    </div>

    <div class="card" style="margin-bottom:12px">
      <div class="ch"><b style="color:#0f172a;font-size:13px">🟢 Poziții Active (${ps.open.length} / ${ps.maxSlots})</b><span>Auto-Close: ${ps.autoClose ? "ACTIV (închide automat la TP sau End Date)" : "OPRIT (închidere manuală)"}</span></div>
      <div class="twrap">
        <table>
          <thead>
            <tr>
              <th style="text-align:left">Symbol</th>
              <th style="text-align:left">Companie</th>
              <th>Dir</th>
              <th>Sumă (€)</th>
              <th>Data Intrare</th>
              <th>End Date (Exit)</th>
              <th>Zile Rămase</th>
              <th>Intrare (€)</th>
              <th>Preț DB (€)</th>
              <th>Target TP (€)</th>
              <th>P&amp;L Est.</th>
              <th>Status</th>
              <th>Acțiune</th>
            </tr>
          </thead>
          <tbody>
            ${enrichedOpen.length === 0 ? `<tr><td colspan="13" style="text-align:center;padding:18px;color:#64748b">Nu ai poziții active. Apasă <b>+ Buy</b> pe orice companie din Screener sau din Seasonal Chart!</td></tr>` :
            enrichedOpen.map(p => {
              const statusBadge = p.isTpHit
                ? `<span style="background:#dcfce7;color:#166534;padding:2px 6px;border-radius:4px;font-weight:800">🎯 TP ATINS</span>`
                : (p.isExpired
                  ? `<span style="background:#fee2e2;color:#991b1b;padding:2px 6px;border-radius:4px;font-weight:800">⏰ EXPIRAT</span>`
                  : `<span style="background:#e0f2fe;color:#0369a1;padding:2px 6px;border-radius:4px;font-weight:700">⏳ În derulare</span>`);
              const daysTxt = p.daysLeft === null ? "—" : (p.daysLeft < 0 ? `<b style="color:#e0483e">${p.daysLeft}d</b>` : (p.daysLeft === 0 ? `<b style="color:#e0483e">AZI</b>` : `${p.daysLeft}d`));
              const chartUrl = `?sym=${encodeURIComponent(p.sym)}${p.sDoy!==undefined?`&s=${p.sDoy}&e=${p.eDoy}&dir=${p.dir}`:""}`;
              return `<tr>
                <td style="text-align:left"><a href="${chartUrl}" target="_blank" style="color:#009bb0;font-weight:800;text-decoration:none">${p.sym}</a></td>
                <td style="text-align:left">${p.name}</td>
                <td><b style="color:${p.dir==="long"?"#009bb0":"#e0483e"}">${p.dir.toUpperCase()}</b></td>
                <td><b>${p.investedEur.toFixed(0)} €</b></td>
                <td>${p.entryDate}</td>
                <td><b>${p.endDate}</b></td>
                <td>${daysTxt}</td>
                <td>${p.entryPriceEur > 0 ? p.entryPriceEur.toFixed(2) + " €" : "—"}</td>
                <td>${p.curEur > 0 ? p.curEur.toFixed(2) + " €" : "—"}</td>
                <td style="color:#0f766e;font-weight:700">${p.targetPriceEur > 0 ? p.targetPriceEur.toFixed(2) + " €" : "—"}</td>
                <td class="${p.curPnl>=0?"pos":"neg"}">${(p.curPct>=0?"+":"")+p.curPct.toFixed(2)}% (${(p.curPnl>=0?"+":"")+p.curPnl.toFixed(1)} €)</td>
                <td>${statusBadge}</td>
                <td>
                  <button class="btn teal-solid" style="padding:3px 7px;font-size:11px" onclick="closePortfolioPosition('${p.id}')">✔ Vinde</button>
                  <button class="btn" style="padding:3px 6px;font-size:11px" onclick="editOpenPosition('${p.id}')" title="Editează prețul/suma/data">✎</button>
                  <button class="btn" style="padding:3px 6px;font-size:11px;color:#e0483e" onclick="deleteOpenPosition('${p.id}')" title="Șterge">✕</button>
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="ch"><b style="color:#0f172a;font-size:13px">📜 Jurnal Tranzacții Închise (${ps.closed.length})</b><span>Apasă ✎ dacă prețul real executat la broker a diferit cu câțiva cenți</span></div>
      <div class="twrap">
        <table>
          <thead>
            <tr>
              <th style="text-align:left">Symbol</th>
              <th>Dir</th>
              <th>Sumă (€)</th>
              <th>Intrare</th>
              <th>Ieșire</th>
              <th>Preț Intrare</th>
              <th>Preț Ieșire</th>
              <th>Randament %</th>
              <th>Profit / Pierdere (€)</th>
              <th>Motiv</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${ps.closed.length === 0 ? `<tr><td colspan="11" style="text-align:center;padding:14px;color:#64748b">Nicio tranzacție închisă încă.</td></tr>` :
            ps.closed.map(c => `<tr>
              <td style="text-align:left"><b>${c.sym}</b></td>
              <td>${c.dir.toUpperCase()}</td>
              <td>${c.investedEur.toFixed(0)} €</td>
              <td>${c.entryDate}</td>
              <td>${c.exitDate}</td>
              <td>${c.entryPriceEur.toFixed(2)} €</td>
              <td>${c.exitPriceEur.toFixed(2)} €</td>
              <td class="${c.retPct>=0?"pos":"neg"}"><b>${(c.retPct>=0?"+":"")+c.retPct.toFixed(2)}%</b></td>
              <td class="${c.pnlEur>=0?"pos":"neg"}"><b>${(c.pnlEur>=0?"+":"")+c.pnlEur.toFixed(2)} €</b></td>
              <td>${c.reason}</td>
              <td>
                <button class="btn" style="padding:2px 5px;font-size:10px" onclick="editClosedPosition('${c.id}')" title="Editează prețurile reale">✎</button>
                <button class="btn" style="padding:2px 5px;font-size:10px;color:#94a3b8" onclick="deleteClosedPosition('${c.id}')" title="Șterge">🗑</button>
              </td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>
  </div>
  `;
}

setTimeout(() => {
  runAutoCloseCheck();
  updatePortfolioTabBadge();
}, 1200);
