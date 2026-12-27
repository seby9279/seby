const PORTF_LS_KEY = "seasonax_portfolio_v1";
const PORTF_ALERTS_SENT_KEY = "seasonax_portfolio_alerts_sent_v1";
const PORTF_GH_CFG_KEY = "seasonax_4y_gh_cfg_v1";

const GH_API_BASE = ["https://api", "github", "com"].join(".") + "/repos/";
const GH_RAW_BASE = ["https://raw", "githubusercontent", "com"].join(".") + "/";
const TG_API_BASE = ["https://api", "telegram", "org"].join(".") + "/bot";

function getPortfolioState(){
  const def = { budgetEur: 30000, maxSlots: 20, taxFreeEur: 2000, autoClose: true, ntfyTopic: "", updatedAt: 0, open: [], closed: [] };
  let local = null;
  try{ local = JSON.parse(localStorage.getItem(PORTF_LS_KEY) || "null"); }catch(e){}
  const remote = (typeof SAVED_PORTFOLIO_DATA !== "undefined" && SAVED_PORTFOLIO_DATA && typeof SAVED_PORTFOLIO_DATA === "object") ? SAVED_PORTFOLIO_DATA : null;

  let chosen = local;
  if(remote && (!local || (Number(remote.updatedAt) || 0) > (Number(local.updatedAt) || 0))){
    chosen = remote;
    try{ localStorage.setItem(PORTF_LS_KEY, JSON.stringify(remote)); }catch(e){}
  }
  if(chosen && typeof chosen === "object"){
    return Object.assign(def, chosen, {
      autoClose: chosen.autoClose !== undefined ? !!chosen.autoClose : true,
      ntfyTopic: chosen.ntfyTopic || "",
      updatedAt: Number(chosen.updatedAt) || 0,
      open: Array.isArray(chosen.open) ? chosen.open : [],
      closed: Array.isArray(chosen.closed) ? chosen.closed : []
    });
  }
  return def;
}

function getGithubSyncConfig(){
  try{
    const raw = JSON.parse(localStorage.getItem(PORTF_GH_CFG_KEY) || "null");
    if(raw && raw.repo && raw.token){
      return { repo: raw.repo.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, ""), token: raw.token.trim() };
    }
  }catch(e){}
  return null;
}

async function pushPortfolioToGithub(ps){
  const cfg = getGithubSyncConfig();
  if(!cfg || !cfg.repo || !cfg.token) return false;
  const badge = document.getElementById("statusBadge");
  try{
    const apiUrl = GH_API_BASE + cfg.repo + "/contents/portfolio_data.js";
    const headers = { "Authorization": "Bearer " + cfg.token, "Accept": "application/vnd.github+json" };
    let sha = null;
    const getRes = await fetch(apiUrl + "?t=" + Date.now(), { headers });
    if(getRes.ok){ const j = await getRes.json(); sha = j.sha; }
    const fileTxt = "var SAVED_PORTFOLIO_DATA = " + JSON.stringify(ps, null, 2) + ";\n";
    const bytes = new TextEncoder().encode(fileTxt);
    let bin = "";
    for(let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Sync portfolio positions", content: btoa(bin), ...(sha ? { sha } : {}) })
    });
    if(putRes.ok){
      window.SAVED_PORTFOLIO_DATA = ps;
      if(badge){ badge.style.background = "#dcfce7"; badge.style.color = "#166534"; badge.textContent = "☁️ Portfolio sincronizat PC ↔ Telefon!"; }
      return true;
    } else if(badge){
      badge.style.background = "#fee2e2"; badge.style.color = "#991b1b"; badge.textContent = "⚠️ GitHub HTTP " + putRes.status;
    }
  }catch(e){
    if(badge){ badge.style.background = "#fef3c7"; badge.style.color = "#92400e"; badge.textContent = "⚠️ Eroare rețea GitHub"; }
  }
  return false;
}

async function fetchRemotePortfolioJson(cfg){
  let decoded = null;
  if(cfg.token){
    const res = await fetch(GH_API_BASE + cfg.repo + "/contents/portfolio_data.js?t=" + Date.now(), {
      headers: { "Authorization": "Bearer " + cfg.token, "Accept": "application/vnd.github+json" }
    }).catch(() => null);
    if(res && res.ok){
      const j = await res.json();
      if(j && j.content){
        const bin = atob(j.content.replace(/\s+/g, ""));
        const bytes = new Uint8Array(bin.length);
        for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        decoded = new TextDecoder().decode(bytes);
      }
    }
  }
  if(!decoded){
    const rawRes = await fetch(GH_RAW_BASE + cfg.repo + "/main/portfolio_data.js?t=" + Date.now()).catch(() => null);
    if(rawRes && rawRes.ok) decoded = await rawRes.text();
  }
  if(!decoded) return null;
  const eqIdx = decoded.indexOf("=");
  if(eqIdx === -1) return null;
  let jsonStr = decoded.slice(eqIdx + 1).trim();
  if(jsonStr.endsWith(";")) jsonStr = jsonStr.slice(0, -1).trim();
  const remote = JSON.parse(jsonStr);
  return (remote && typeof remote === "object") ? remote : null;
}

async function pullPortfolioFromGithub(forceOverwrite){
  const cfg = getGithubSyncConfig();
  if(!cfg || !cfg.repo) return false;
  try{
    const remote = await fetchRemotePortfolioJson(cfg);
    if(!remote) return false;
    const local = getPortfolioState();
    const remoteTs = Number(remote.updatedAt) || 0, localTs = Number(local.updatedAt) || 0;
    const localEmpty = (!local.open || !local.open.length) && (!local.closed || !local.closed.length);
    const remoteHasData = (Array.isArray(remote.open) && remote.open.length > 0) || (Array.isArray(remote.closed) && remote.closed.length > 0);
    if(forceOverwrite || remoteTs > localTs || (localEmpty && remoteHasData)){
      window.SAVED_PORTFOLIO_DATA = remote;
      localStorage.setItem(PORTF_LS_KEY, JSON.stringify(remote));
      updatePortfolioTabBadge();
      if(document.getElementById("portfolioView")?.style.display !== "none") renderPortfolioView();
      return true;
    } else if(localTs > remoteTs && !localEmpty){
      await pushPortfolioToGithub(local);
    }
  }catch(e){}
  return false;
}

function setupPortfolioCloudSync(){
  const cur = getGithubSyncConfig() || { repo: "seby9279/seby", token: "" };
  const repo = prompt("Introdu Repository-ul GitHub (ex: seby9279/seby):", cur.repo || "seby9279/seby");
  if(!repo) return;
  const token = prompt("Introdu GitHub Token (ghp_...):", cur.token || "");
  if(!token) return;
  localStorage.setItem(PORTF_GH_CFG_KEY, JSON.stringify({ repo: repo.trim(), token: token.trim() }));
  pullPortfolioFromGithub(true).then(pulled => {
    if(!pulled){
      const ps = getPortfolioState();
      if((ps.open && ps.open.length > 0) || (ps.closed && ps.closed.length > 0)) savePortfolioState(ps);
    }
    renderPortfolioView();
  });
}

async function manualSyncPortfolioNow(forcePull){
  const cfg = getGithubSyncConfig();
  if(!cfg || !cfg.repo || !cfg.token){ setupPortfolioCloudSync(); return; }
  const badge = document.getElementById("statusBadge");
  if(badge){ badge.style.background = "#e0f2fe"; badge.style.color = "#0369a1"; badge.textContent = "⏳ Sincronizez portofoliul cu GitHub..."; }
  const pulled = await pullPortfolioFromGithub(!!forcePull);
  if(!pulled) await pushPortfolioToGithub(getPortfolioState());
  else if(badge){ badge.style.background = "#dcfce7"; badge.style.color = "#166534"; badge.textContent = "✅ Date încărcate din Cloud!"; }
  renderPortfolioView();
}

function savePortfolioState(ps){
  ps.updatedAt = Date.now();
  try{ localStorage.setItem(PORTF_LS_KEY, JSON.stringify(ps)); }catch(e){}
  updatePortfolioTabBadge();
  pushPortfolioToGithub(ps);
}

function parseTelegramConfig(rawVal){
  const txt = (rawVal || "").trim();
  const sep = txt.indexOf("|");
  if(sep === -1) return null;
  const token = txt.slice(0, sep).trim(), chatId = txt.slice(sep + 1).trim();
  if(!token || !chatId || token.indexOf(":") === -1) return null;
  return { token, chatId };
}

function sendPhoneAlarmNotification(title, body, uniqueKey){
  const todayIso = new Date().toISOString().slice(0, 10);
  const fullKey = todayIso + "_" + (uniqueKey || title);
  if(uniqueKey && uniqueKey !== "test_ok"){
    try{
      const sent = JSON.parse(localStorage.getItem(PORTF_ALERTS_SENT_KEY) || "{}");
      if(sent[fullKey]) return;
      sent[fullKey] = Date.now();
      localStorage.setItem(PORTF_ALERTS_SENT_KEY, JSON.stringify(sent));
    }catch(e){}
  }
  const ps = getPortfolioState();
  const tg = parseTelegramConfig(document.getElementById("pfNtfyInp")?.value || ps.ntfyTopic || "");
  if(tg){
    fetch(TG_API_BASE + encodeURIComponent(tg.token) + "/sendMessage?chat_id=" + encodeURIComponent(tg.chatId) + "&text=" + encodeURIComponent(`${title}\n${body}`)).catch(() => {});
  }
}

function testPhoneAlarm(){
  const ps = getPortfolioState();
  if(!parseTelegramConfig(document.getElementById("pfNtfyInp")?.value || ps.ntfyTopic || "")){
    alert("Introdu datele în căsuța 'Push Telefon' sub forma:\nTOKEN|CHAT_ID");
    return;
  }
  sendPhoneAlarmNotification("📈 Test Alarmă Portfolio", "Sistemul de alarme Telegram funcționează!", "test_ok");
  alert("Mesaj de test trimis pe Telegram!");
}

function runAutoCloseCheck(){
  const ps = getPortfolioState();
  if(!ps.open.length) return 0;
  const todayIso = new Date().toISOString().slice(0, 10);
  const remainingOpen = [];
  let autoClosedCount = 0;

  ps.open.forEach(p => {
    const curEur = getLivePriceEurForSym(p.sym) || 0;
    const isTpHit = p.targetPriceEur > 0 && curEur > 0 && (p.dir === "short" ? curEur <= p.targetPriceEur : curEur >= p.targetPriceEur);
    const isExpired = p.endDate && p.endDate <= todayIso;
    const daysLeft = p.endDate ? Math.ceil((new Date(p.endDate) - new Date(todayIso)) / 86400000) : null;

    if(isTpHit) sendPhoneAlarmNotification(`🎯 TP ATINS: ${p.sym}`, `${p.sym} a atins ținta de ${p.targetPriceEur.toFixed(2)} € (Preț DB: ${curEur.toFixed(2)} €).`, `tp_${p.id}`);
    else if(isExpired) sendPhoneAlarmNotification(`⏰ EXPIRAT: ${p.sym}`, `Timpul sezonier pentru ${p.sym} s-a încheiat (${p.endDate}).`, `exp_${p.id}`);
    else if(daysLeft !== null && daysLeft >= 1 && daysLeft <= 2) sendPhoneAlarmNotification(`⏳ Expiră în ${daysLeft} zile: ${p.sym}`, `${p.sym} ajunge la End Date pe ${p.endDate}.`, `soon_${p.id}`);

    if(ps.autoClose && isTpHit){
      const exitPriceEur = Number(p.targetPriceEur);
      const sign = p.dir === "short" ? -1 : 1;
      const retPct = p.entryPriceEur > 0 ? (((exitPriceEur - p.entryPriceEur) / p.entryPriceEur) * 100 * sign) : 0;
      ps.closed.unshift({ ...p, exitDate: todayIso, exitPriceEur, retPct, pnlEur: (p.investedEur || 0) * (retPct / 100), reason: "⚡ Auto-TP atins" });
      autoClosedCount++;
    } else remainingOpen.push(p);
  });

  if(autoClosedCount > 0){
    ps.open = remainingOpen;
    savePortfolioState(ps);
  }
  return autoClosedCount;
}

function updatePortfolioTabBadge(){
  const tab = document.getElementById("tabPortfolio");
  if(!tab) return;
  const ps = getPortfolioState();
  const todayIso = new Date().toISOString().slice(0, 10);
  const dueCnt = ps.open.filter(p => p.endDate && p.endDate <= todayIso).length;
  tab.innerHTML = `💼 Portfolio (${ps.open.length}/${ps.maxSlots})` + (dueCnt > 0 ? ` <span style="background:#e0483e;color:#fff;font-size:10px;padding:1px 5px;border-radius:10px;font-weight:800">${dueCnt} EXIT</span>` : "");
}

function doyToNextIsoDate(eDoy, sDoy){
  const now = new Date(), curYr = now.getFullYear();
  const todayDoy = typeof dateToDoy === "function" ? dateToDoy(curYr, now.getMonth() + 1, now.getDate()) : 0;
  let targetYr = curYr;
  if(eDoy < todayDoy - 5 || (sDoy !== undefined && eDoy < sDoy && todayDoy >= sDoy)) targetYr = curYr + 1;
  let rem = ((eDoy % 365) + 365) % 365, m = 0;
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
  const curEur = entryEur > 0 ? entryEur : getLivePriceEurForSym(sym);
  const mult = dir === "short" ? (1 - avgTargetPct / 100) : (1 + avgTargetPct / 100);
  const tpEur = targetEur > 0 ? targetEur : (curEur > 0 ? curEur * mult : 0);
  if(ps.open.some(p => p.sym === sym) && !confirm(`${sym} este deja în portofoliu. Adaugi încă o tranșă?`)) return;

  ps.open.unshift({
    id: "pos_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
    sym, name: name || sym, dir: dir || "long", investedEur: slotEur,
    entryDate: new Date().toISOString().slice(0, 10), endDate: doyToNextIsoDate(eDoy, sDoy),
    entryPriceEur: Number(curEur.toFixed(4)), targetPriceEur: Number(tpEur.toFixed(4)),
    targetPct: Number((avgTargetPct || 0).toFixed(2)), hitPct: Math.round(hitPct || 0), comment: "", sDoy, eDoy
  });
  savePortfolioState(ps);
  const badge = document.getElementById("statusBadge");
  if(badge){ badge.style.background = "#dcfce7"; badge.style.color = "#166534"; badge.textContent = `✅ Adăugat ${sym} (${slotEur.toFixed(0)} €) în Portfolio!`; }
  if(document.getElementById("portfolioView")?.style.display !== "none") renderPortfolioView();
}

function quickAddCurrentChartToPortfolio(){
  if(typeof st === "undefined" || !st.sym) return;
  const name = document.getElementById("tN")?.textContent?.trim() || st.sym;
  const curEur = (typeof getChartLatestPriceUsd === "function" ? getChartLatestPriceUsd() : 0) * (typeof getChartUsdToEurRate === "function" ? getChartUsdToEurRate() : 0.92);
  const m = (document.getElementById("recAvgPct")?.textContent || "0").match(/([+-]?\d+(\.\d+)?)%/);
  const avgTargetPct = m ? parseFloat(m[1]) : 8;
  const tpEur = curEur * (st.dir === "short" ? (1 - avgTargetPct / 100) : (1 + avgTargetPct / 100));
  quickAddToPortfolioFromScreener(st.sym, name, st.dir, st.sDoy, st.eDoy, curEur, tpEur, avgTargetPct, 85);
}

function updatePortfolioSettings(){
  const ps = getPortfolioState();
  const b = parseFloat(document.getElementById("pfBudgetInp")?.value || "30000");
  const s = parseInt(document.getElementById("pfSlotsInp")?.value || "20", 10);
  const tf = parseFloat(document.getElementById("pfTaxFreeInp")?.value || "2000");
  if(b > 0) ps.budgetEur = b;
  if(s >= 1 && s <= 100) ps.maxSlots = s;
  if(tf >= 0) ps.taxFreeEur = tf;
  if(document.getElementById("pfAutoCloseChk")) ps.autoClose = !!document.getElementById("pfAutoCloseChk").checked;
  if(document.getElementById("pfNtfyInp")) ps.ntfyTopic = document.getElementById("pfNtfyInp").value.trim();
  savePortfolioState(ps);
  renderPortfolioView();
}

function addManualPortfolioPos(){
  const sym = (document.getElementById("pfNewSym")?.value || "").trim().toUpperCase();
  if(!sym){ alert("Introdu simbolul (ex: AAPL, NVDA)"); return; }
  const dir = document.getElementById("pfNewDir")?.value || "long";
  const ps = getPortfolioState();
  const defAmt = Math.round((ps.budgetEur / Math.max(1, ps.maxSlots)) * 100) / 100;
  const amt = parseFloat(document.getElementById("pfNewAmt")?.value || String(defAmt)) || defAmt;
  const entryP = parseFloat(document.getElementById("pfNewEntryP")?.value || "0") || getLivePriceEurForSym(sym);
  const tpP = parseFloat(document.getElementById("pfNewTpP")?.value || "0");
  const endDt = document.getElementById("pfNewEndDt")?.value || new Date(Date.now() + 45*86400000).toISOString().slice(0,10);

  ps.open.unshift({
    id: "pos_" + Date.now(), sym, name: sym, dir, investedEur: amt,
    entryDate: new Date().toISOString().slice(0, 10), endDate: endDt,
    entryPriceEur: entryP, targetPriceEur: tpP,
    targetPct: entryP > 0 && tpP > 0 ? (((tpP - entryP) / entryP) * 100 * (dir === "short" ? -1 : 1)) : 0,
    hitPct: 0, comment: ""
  });
  savePortfolioState(ps);
  renderPortfolioView();
}

function syncExcelCommentColumnWidth(tableSelector){
  const tbl = document.querySelector(tableSelector);
  if(!tbl) return;
  const cells = tbl.querySelectorAll(".pf-cmt-cell");
  let maxPx = 150;
  cells.forEach(cell => {
    const txt = cell.querySelector(".pf-cmt-inp")?.value || "";
    const estPx = Math.max(150, txt.length * 7.6 + 26);
    if(estPx > maxPx) maxPx = estPx;
  });
  cells.forEach(cell => { cell.style.minWidth = maxPx + "px"; cell.style.width = maxPx + "px"; });
}

function onPortfolioCommentInput(inp, tableSelector){ if(inp) syncExcelCommentColumnWidth(tableSelector); }

function savePortfolioComment(posId, kind, rawVal){
  const ps = getPortfolioState();
  const item = (kind === "closed" ? ps.closed : ps.open).find(p => p.id === posId);
  if(!item || (item.comment || "") === String(rawVal || "")) return;
  item.comment = String(rawVal || "");
  savePortfolioState(ps);
}
function recalcTargetFromEntry(pos, newEntryEur){
  const oldEntry = Number(pos.entryPriceEur) || 0, oldTp = Number(pos.targetPriceEur) || 0;
  const sign = pos.dir === "short" ? -1 : 1;
  let pct = (oldEntry > 0 && oldTp > 0) ? (((oldTp - oldEntry) / oldEntry) * 100 * sign) : (Number(pos.targetPct) || 0);
  pos.entryPriceEur = Number(newEntryEur.toFixed(4));
  if(pct !== 0){
    pos.targetPct = Number(pct.toFixed(4));
    pos.targetPriceEur = Number((newEntryEur * (pos.dir === "short" ? (1 - pct / 100) : (1 + pct / 100))).toFixed(4));
  }
}

function editOpenEntryPriceOnly(posId){
  const ps = getPortfolioState();
  const pos = ps.open.find(p => p.id === posId);
  if(!pos) return;
  const pctInfo = pos.targetPct ? ` (Target TP: ${pos.dir === "short" ? "-" : "+"}${Math.abs(pos.targetPct).toFixed(2)}%)` : "";
  const entryStr = prompt(`Preț real de cumpărare în EUR pentru ${pos.sym}${pctInfo}\nTarget TP se va recalcula automat:`, pos.entryPriceEur > 0 ? pos.entryPriceEur.toFixed(2) : "");
  if(entryStr === null) return;
  const newEntry = parseFloat(entryStr.replace(",", "."));
  if(isNaN(newEntry) || newEntry <= 0){ alert("Preț invalid."); return; }
  recalcTargetFromEntry(pos, newEntry);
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
  const newEntry = parseFloat(entryStr.replace(",", ".")), newExit = parseFloat(exitStr.replace(",", "."));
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
  const exitStr = prompt(`Preț real de vânzare în EUR pentru ${pos.sym} (Intrare: ${pos.entryPriceEur.toFixed(2)} € • Target: ${pos.targetPriceEur.toFixed(2)} €):`, liveEur > 0 ? liveEur.toFixed(2) : "");
  if(exitStr === null) return;
  const exitPriceEur = parseFloat(exitStr.replace(",", "."));
  if(isNaN(exitPriceEur) || exitPriceEur <= 0){ alert("Preț invalid."); return; }
  const reason = prompt("Motiv închidere:", exitPriceEur >= pos.targetPriceEur && pos.dir === "long" ? "TP atins" : "End date") || "Manual";
  const sign = pos.dir === "short" ? -1 : 1;
  const retPct = pos.entryPriceEur > 0 ? (((exitPriceEur - pos.entryPriceEur) / pos.entryPriceEur) * 100 * sign) : 0;
  ps.closed.unshift({ ...pos, exitDate: new Date().toISOString().slice(0, 10), exitPriceEur, retPct, pnlEur: pos.investedEur * (retPct / 100), reason });
  ps.open.splice(idx, 1);
  savePortfolioState(ps);
  renderPortfolioView();
}

function deleteOpenPosition(posId){
  if(!confirm("Ștergi această poziție din listă?")) return;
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
    ["Status","Symbol","Direction","Invested EUR","Entry Date","End/Exit Date","Entry EUR","Target/Exit EUR","P&L %","P&L EUR","Note","Comentarii"].join(","),
    ...ps.open.map(p => ["OPEN", p.sym, p.dir.toUpperCase(), p.investedEur.toFixed(2), p.entryDate, p.endDate, p.entryPriceEur.toFixed(2), p.targetPriceEur.toFixed(2), p.targetPct.toFixed(2)+"%", "", "Activ", `"${(p.comment||"").replace(/"/g,'""')}"`].join(",")),
    ...ps.closed.map(c => ["CLOSED", c.sym, c.dir.toUpperCase(), c.investedEur.toFixed(2), c.entryDate, c.exitDate, c.entryPriceEur.toFixed(2), c.exitPriceEur.toFixed(2), c.retPct.toFixed(2)+"%", c.pnlEur.toFixed(2), `"${c.reason}"`, `"${(c.comment||"").replace(/"/g,'""')}"`].join(","))
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
  a.download = "seasonax_portfolio_30k.csv";
  a.click();
}

function buildDaysProgressBarHtml(daysLeft, entryDate, endDate, compactMob){
  if(daysLeft === null || !endDate) return "—";
  let totalDays = 45;
  if(entryDate && endDate){ const diff = Math.round((new Date(endDate) - new Date(entryDate)) / 86400000); if(diff > 0) totalDays = diff; }
  const fillPct = daysLeft <= 0 ? 100 : Math.min(100, Math.max(8, Math.round((Math.max(0, totalDays - Math.max(0, daysLeft)) / Math.max(1, totalDays)) * 100)));
  let fillBg = "#a7f3d0", borderCol = "#10b981", txtCol = "#065f46";
  if(daysLeft <= 2){ fillBg = "#fecaca"; borderCol = "#ef4444"; txtCol = "#991b1b"; }
  else if(daysLeft <= 5){ fillBg = "#fde68a"; borderCol = "#f59e0b"; txtCol = "#92400e"; }
  const label = compactMob ? (daysLeft < 0 ? `${daysLeft}d` : (daysLeft === 0 ? "AZI" : `${daysLeft}d (${endDate.slice(5)})`)) : (daysLeft < 0 ? `${daysLeft}d` : (daysLeft === 0 ? "AZI" : `${daysLeft}d`));
  return `<div class="pf-pbar ${compactMob ? "pf-pbar-mob" : ""}" style="border-color:${borderCol}"><div class="pf-pbar-fill" style="width:${fillPct}%;background:${fillBg}"></div><span class="pf-pbar-lbl" style="color:${txtCol}">${label}</span></div>`;
}

function buildPriceTpProgressBarHtml(entryEur, curEur, tpEur, dir, compactMob){
  if(!tpEur || tpEur <= 0) return "—";
  const curStr = curEur > 0 ? curEur.toFixed(2) : "—", label = `${curStr} / ${tpEur.toFixed(2)} €`;
  if(!entryEur || entryEur <= 0 || !curEur || curEur <= 0) return `<div class="pf-pbar pf-pbar-tp ${compactMob ? "pf-pbar-mob" : ""}" style="border-color:#94a3b8"><div class="pf-pbar-fill" style="width:0%"></div><span class="pf-pbar-lbl" style="color:#334155">${label}</span></div>`;
  const isBelow = dir === "short" ? (curEur > entryEur) : (curEur < entryEur);
  let fillPct = 0, fillBg = "#bbf7d0", borderCol = "#16a34a", txtCol = "#14532d";
  if(isBelow){
    fillPct = Math.min(100, Math.max(15, Math.round(Math.abs((curEur - entryEur) / entryEur) * 1000)));
    fillBg = "#fecaca"; borderCol = "#ef4444"; txtCol = "#991b1b";
  } else {
    const totalDist = Math.abs(tpEur - entryEur), curDist = Math.abs(curEur - entryEur);
    fillPct = totalDist > 0 ? Math.min(100, Math.max(8, Math.round((curDist / totalDist) * 100))) : 100;
    fillBg = fillPct >= 100 ? "#86efac" : "#bbf7d0";
  }
  return `<div class="pf-pbar pf-pbar-tp ${compactMob ? "pf-pbar-mob" : ""}" style="border-color:${borderCol}"><div class="pf-pbar-fill" style="width:${fillPct}%;background:${fillBg}"></div><span class="pf-pbar-lbl" style="color:${txtCol}">${label}</span></div>`;
}

function escapeHtmlAttr(str){
  return String(str || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
let pfSelectedWeekFilter = -1;
let pfShowMonthCal = false;

function togglePfWeekFilter(wIdx){
  pfSelectedWeekFilter = (pfSelectedWeekFilter === wIdx) ? -1 : wIdx;
  renderPortfolioView();
}

function togglePfMonthCalendar(){
  pfShowMonthCal = !pfShowMonthCal;
  renderPortfolioView();
}

function buildSlotRotationCalendarHtml(enrichedOpen, todayIso){
  const baseDate = new Date(todayIso + "T00:00:00");
  const weeks = [];
  for(let w = 0; w < 4; w++){
    const wStart = new Date(baseDate.getTime() + w * 7 * 86400000);
    const wEnd = new Date(baseDate.getTime() + (w * 7 + 6) * 86400000);
    const sIso = wStart.toISOString().slice(0, 10);
    const eIso = wEnd.toISOString().slice(0, 10);
    const lblStart = wStart.getDate() + " " + mNames[wStart.getMonth()];
    const lblEnd = wEnd.getDate() + " " + mNames[wEnd.getMonth()];
    const items = enrichedOpen.filter(p => p.endDate && (w === 0 ? p.endDate <= eIso : (p.endDate >= sIso && p.endDate <= eIso)));
    const cashEur = items.reduce((a, b) => a + (Number(b.investedEur) || 0), 0);
    weeks.push({ w, label: `${lblStart} – ${lblEnd}`, items, cashEur });
  }

  const cardsHtml = weeks.map(wk => {
    const isSel = pfSelectedWeekFilter === wk.w;
    const cnt = wk.items.length;
    const symsTxt = cnt > 0
      ? wk.items.slice(0, 4).map(x => `${x.sym} (${x.endDate.slice(8)}.${x.endDate.slice(5,7)})`).join(", ") + (cnt > 4 ? ` +${cnt - 4}` : "")
      : "Nicio eliberare";
    return `<div class="pf-wcard ${isSel ? "sel" : ""}" onclick="togglePfWeekFilter(${wk.w})" title="Click pentru a filtra pozițiile din această săptămână">` +
      `<div class="pf-wcard-top"><span>Săpt. ${wk.w + 1} (${wk.label})</span><span>${cnt > 0 ? "🟢" : "⚪"} <b>${cnt}</b> slot${cnt === 1 ? "" : "uri"}</span></div>` +
      `<div class="pf-wcard-cash">${wk.cashEur > 0 ? ("+" + wk.cashEur.toFixed(0) + " € cash") : "0 € cash"}</div>` +
      `<div class="pf-wcard-syms">${symsTxt}</div>` +
    `</div>`;
  }).join("");

  let monthCalHtml = "";
  if(pfShowMonthCal){
    const byDate = {};
    enrichedOpen.forEach(p => { if(p.endDate){ if(!byDate[p.endDate]) byDate[p.endDate] = []; byDate[p.endDate].push(p); } });
    const sortedDates = Object.keys(byDate).sort();
    monthCalHtml = `<div class="pf-mcal-box">` +
      (sortedDates.length === 0
        ? `<div style="font-size:11px;color:#64748b">Nu există poziții active cu End Date setat.</div>`
        : sortedDates.map(dt => {
            const list = byDate[dt];
            const sum = list.reduce((a, b) => a + (Number(b.investedEur) || 0), 0);
            const badges = list.map(x => `<span style="background:#e6f7f9;color:#0e7490;border:1px solid #bae6fd;padding:1px 6px;border-radius:4px;font-weight:700;font-size:11px">${x.sym} (${(x.investedEur||0).toFixed(0)} €)</span>`).join(" ");
            return `<div class="pf-mcal-row"><b style="color:#0f172a;min-width:85px">${dt}</b><div style="display:flex;gap:4px;flex-wrap:wrap;flex:1">${badges}</div><b style="color:#166534">+${sum.toFixed(0)} €</b></div>`;
          }).join("")) +
    `</div>`;
  }

  return `<div class="card" style="margin-bottom:10px;padding:9px 11px">` +
    `<div class="ch" style="margin-bottom:7px">` +
      `<b style="color:#0f172a;font-size:12px">📅 Eliberare Sloturi &amp; Cash (Următoarele 28 zile)${pfSelectedWeekFilter !== -1 ? ` • Filtrat Săpt. ${pfSelectedWeekFilter + 1} <a href="#" onclick="event.preventDefault();togglePfWeekFilter(-1)" style="color:#e0483e;margin-left:6px">[Arată toate]</a>` : ""}</b>` +
      `<button class="btn" style="padding:2px 8px;font-size:11px" onclick="togglePfMonthCalendar()">${pfShowMonthCal ? "▲ Ascunde Lista pe Zile" : "📆 Lista pe Zile"}</button>` +
    `</div>` +
    `<div class="pf-wgrid">${cardsHtml}</div>` +
    monthCalHtml +
  `</div>`;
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

  let unrealizedPnl = 0, dueCount = 0, tpHitCount = 0;
  const enrichedOpen = ps.open.map(p => {
    const curEur = getLivePriceEurForSym(p.sym) || p.entryPriceEur || 0;
    const sign = p.dir === "short" ? -1 : 1;
    const curPct = (p.entryPriceEur > 0 && curEur > 0) ? (((curEur - p.entryPriceEur) / p.entryPriceEur) * 100 * sign) : 0;
    const curPnl = (p.investedEur || 0) * (curPct / 100);
    unrealizedPnl += curPnl;
    const isExpired = p.endDate && p.endDate <= todayIso;
    const isTpHit = p.targetPriceEur > 0 && curEur > 0 && (p.dir === "long" ? curEur >= p.targetPriceEur : curEur <= p.targetPriceEur);
    if(isExpired) dueCount++;
    if(isTpHit) tpHitCount++;
    const daysLeft = p.endDate ? Math.ceil((new Date(p.endDate) - new Date(todayIso)) / 86400000) : null;
    return { ...p, curEur, curPct, curPnl, isExpired, isTpHit, daysLeft };
  });

  let visibleOpen = enrichedOpen;
  if(pfSelectedWeekFilter >= 0 && pfSelectedWeekFilter < 4){
    const baseDate = new Date(todayIso + "T00:00:00");
    const sIso = new Date(baseDate.getTime() + pfSelectedWeekFilter * 7 * 86400000).toISOString().slice(0, 10);
    const eIso = new Date(baseDate.getTime() + (pfSelectedWeekFilter * 7 + 6) * 86400000).toISOString().slice(0, 10);
    visibleOpen = enrichedOpen.filter(p => p.endDate && (pfSelectedWeekFilter === 0 ? p.endDate <= eIso : (p.endDate >= sIso && p.endDate <= eIso)));
  }

  const realizedPnl = ps.closed.reduce((a, b) => a + (Number(b.pnlEur) || 0), 0);
  const netRealizedPnl = realizedPnl - (Math.max(0, realizedPnl - ps.taxFreeEur) * 0.26375);
  const closedWinRate = ps.closed.length ? Math.round((ps.closed.filter(c => c.pnlEur > 0).length / ps.closed.length) * 100) : 0;
  const ghCfg = getGithubSyncConfig();
  const hasGh = !!(ghCfg && ghCfg.repo && ghCfg.token);

  const mobOpenHtml = visibleOpen.length === 0
    ? `<div style="text-align:center;padding:12px;color:#64748b;font-size:12px">Nicio poziție în acest interval.</div>`
    : visibleOpen.map(p => {
        const stDot = p.isTpHit ? `<span style="background:#dcfce7;color:#166534;padding:1px 5px;border-radius:3px;font-weight:800;font-size:10px">🎯 TP</span>` : (p.isExpired ? `<span style="background:#fee2e2;color:#991b1b;padding:1px 5px;border-radius:3px;font-weight:800;font-size:10px">⏰ EXP</span>` : "");
        const cUrl = `?sym=${encodeURIComponent(p.sym)}${p.sDoy!==undefined?`&s=${p.sDoy}&e=${p.eDoy}&dir=${p.dir}`:""}`;
        return `<div class="pf-mcard"><div class="pf-mcard-top"><div style="display:flex;align-items:center;gap:5px"><a href="${cUrl}" target="_blank" style="font-size:13.5px;font-weight:800;color:#009bb0;text-decoration:none">${p.sym}</a><span style="font-size:10px;font-weight:800;color:${p.dir==="long"?"#009bb0":"#e0483e"}">${p.dir.toUpperCase()}</span>${stDot}</div><div class="${p.curPnl>=0?"pos":"neg"}" style="font-size:11.5px"><b>${(p.curPct>=0?"+":"")+p.curPct.toFixed(2)}% (${(p.curPnl>=0?"+":"")+p.curPnl.toFixed(1)} €)</b></div></div><div class="pf-mcard-bars" onclick="editOpenEntryPriceOnly('${p.id}')">${buildDaysProgressBarHtml(p.daysLeft, p.entryDate, p.endDate, true)}${buildPriceTpProgressBarHtml(p.entryPriceEur, p.curEur, p.targetPriceEur, p.dir, true)}</div><div style="margin-bottom:5px"><input class="pf-cmt-inp-mob" type="text" value="${escapeHtmlAttr(p.comment || "")}" placeholder="Adaugă comentariu..." onchange="savePortfolioComment('${p.id}','open',this.value)" onkeydown="if(event.key==='Enter'){this.blur()}"></div><div class="pf-mcard-actions"><button class="btn teal-solid" onclick="closePortfolioPosition('${p.id}')">✔ Vinde</button><button class="btn" style="color:#e0483e;flex:0.35" onclick="deleteOpenPosition('${p.id}')">✕</button></div></div>`;
      }).join("");

  const deskOpenHtml = visibleOpen.length === 0
    ? `<tr><td colspan="14" style="text-align:center;padding:18px;color:#64748b">Nicio poziție activă în acest interval.</td></tr>`
    : visibleOpen.map(p => {
        const stBadge = p.isTpHit ? `<span style="background:#dcfce7;color:#166534;padding:2px 6px;border-radius:4px;font-weight:800">🎯 TP ATINS</span>` : (p.isExpired ? `<span style="background:#fee2e2;color:#991b1b;padding:2px 6px;border-radius:4px;font-weight:800">⏰ EXPIRAT</span>` : `<span style="background:#e0f2fe;color:#0369a1;padding:2px 6px;border-radius:4px;font-weight:700">⏳ În derulare</span>`);
        const cUrl = `?sym=${encodeURIComponent(p.sym)}${p.sDoy!==undefined?`&s=${p.sDoy}&e=${p.eDoy}&dir=${p.dir}`:""}`;
        const entCell = `<span class="pf-edit-price" onclick="editOpenEntryPriceOnly('${p.id}')" title="Click pentru a modifica prețul real">${p.entryPriceEur > 0 ? p.entryPriceEur.toFixed(2) + " €" : "—"}</span>`;
        const cmtCell = `<td class="pf-cmt-cell" onclick="event.stopPropagation()"><input class="pf-cmt-inp" type="text" value="${escapeHtmlAttr(p.comment || "")}" placeholder="Scrie comentariu..." oninput="onPortfolioCommentInput(this,'#pfOpenTbl')" onblur="savePortfolioComment('${p.id}','open',this.value)" onkeydown="if(event.key==='Enter'){this.blur()}"></td>`;
        return `<tr><td style="text-align:left"><a href="${cUrl}" target="_blank" style="color:#009bb0;font-weight:800;text-decoration:none">${p.sym}</a></td><td style="text-align:left">${p.name}</td><td><b style="color:${p.dir==="long"?"#009bb0":"#e0483e"}">${p.dir.toUpperCase()}</b></td><td><b>${p.investedEur.toFixed(0)} €</b></td><td>${p.entryDate}</td><td><b>${p.endDate}</b></td><td style="text-align:center">${buildDaysProgressBarHtml(p.daysLeft, p.entryDate, p.endDate, false)}</td><td>${entCell}</td><td>${p.curEur > 0 ? p.curEur.toFixed(2) + " €" : "—"}</td><td style="text-align:center">${buildPriceTpProgressBarHtml(p.entryPriceEur, p.curEur, p.targetPriceEur, p.dir, false)}</td><td class="${p.curPnl>=0?"pos":"neg"}">${(p.curPct>=0?"+":"")+p.curPct.toFixed(2)}% (${(p.curPnl>=0?"+":"")+p.curPnl.toFixed(1)} €)</td><td>${stBadge}</td><td><button class="btn teal-solid" style="padding:3px 7px;font-size:11px" onclick="closePortfolioPosition('${p.id}')">✔ Vinde</button> <button class="btn" style="padding:3px 6px;font-size:11px;color:#e0483e" onclick="deleteOpenPosition('${p.id}')">✕</button></td>${cmtCell}</tr>`;
      }).join("");

  const mobClosedHtml = ps.closed.length === 0
    ? `<div style="text-align:center;padding:10px;color:#64748b;font-size:11.5px">Nicio tranzacție închisă încă.</div>`
    : ps.closed.map(c => `<div class="pf-mcard"><div class="pf-mcard-top"><div><b style="font-size:13px">${c.sym}</b> <span style="font-size:10px;color:#64748b">${c.dir.toUpperCase()} • ${c.exitDate}</span></div><div class="${c.pnlEur>=0?"pos":"neg"}" style="font-size:12px"><b>${(c.retPct>=0?"+":"")+c.retPct.toFixed(2)}% (${(c.pnlEur>=0?"+":"")+c.pnlEur.toFixed(2)} €)</b></div></div><div style="margin-bottom:5px"><input class="pf-cmt-inp-mob" type="text" value="${escapeHtmlAttr(c.comment || "")}" placeholder="Comentariu..." onchange="savePortfolioComment('${c.id}','closed',this.value)" onkeydown="if(event.key==='Enter'){this.blur()}"></div><div class="pf-mcard-actions"><button class="btn" onclick="editClosedPosition('${c.id}')">✎ Preț</button><button class="btn" style="color:#94a3b8;flex:0.35" onclick="deleteClosedPosition('${c.id}')">🗑</button></div></div>`).join("");

  const deskClosedHtml = ps.closed.length === 0
    ? `<tr><td colspan="12" style="text-align:center;padding:14px;color:#64748b">Nicio tranzacție închisă încă.</td></tr>`
    : ps.closed.map(c => {
        const cmtCell = `<td class="pf-cmt-cell" onclick="event.stopPropagation()"><input class="pf-cmt-inp" type="text" value="${escapeHtmlAttr(c.comment || "")}" placeholder="Scrie comentariu..." oninput="onPortfolioCommentInput(this,'#pfClosedTbl')" onblur="savePortfolioComment('${c.id}','closed',this.value)" onkeydown="if(event.key==='Enter'){this.blur()}"></td>`;
        return `<tr><td style="text-align:left"><b>${c.sym}</b></td><td>${c.dir.toUpperCase()}</td><td>${c.investedEur.toFixed(0)} €</td><td>${c.entryDate}</td><td>${c.exitDate}</td><td>${c.entryPriceEur.toFixed(2)} €</td><td>${c.exitPriceEur.toFixed(2)} €</td><td class="${c.retPct>=0?"pos":"neg"}"><b>${(c.retPct>=0?"+":"")+c.retPct.toFixed(2)}%</b></td><td class="${c.pnlEur>=0?"pos":"neg"}"><b>${(c.pnlEur>=0?"+":"")+c.pnlEur.toFixed(2)} €</b></td><td>${c.reason}</td><td><button class="btn" style="padding:2px 5px;font-size:10px" onclick="editClosedPosition('${c.id}')">✎</button> <button class="btn" style="padding:2px 5px;font-size:10px;color:#94a3b8" onclick="deleteClosedPosition('${c.id}')">🗑</button></td>${cmtCell}</tr>`;
      }).join("");

  el.innerHTML = `
  <style>
    .pf-wrap{max-width:1400px;margin:0 auto;padding:10px 12px}
    .pf-kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:10px}
    .pf-wgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
    .pf-wcard{background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:7px 9px;cursor:pointer;transition:all .15s}
    .pf-wcard:hover{border-color:#009bb0;background:#f0fdfa}
    .pf-wcard.sel{border:2px solid #009bb0;background:#e6f7f9}
    .pf-wcard-top{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#475569;margin-bottom:2px}
    .pf-wcard-cash{font-size:13.5px;font-weight:800;color:#0f766e;margin-bottom:2px}
    .pf-wcard-syms{font-size:10.5px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .pf-mcal-box{margin-top:8px;padding-top:8px;border-top:1px dashed #cbd5e1;display:flex;flex-direction:column;gap:5px}
    .pf-mcal-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 6px;background:#f8fafc;border-radius:4px;font-size:11.5px}
    .pf-cfg-bar{background:#fff;border-bottom:1px solid #e2e8f0;padding:10px 16px;border-left:4px solid #0f766e}
    .pf-cfg-row{display:flex;gap:10px;flex-wrap:wrap;align-items:end;justify-content:space-between}
    .pf-cfg-inputs{display:flex;gap:8px;flex-wrap:wrap;align-items:end}
    .pf-add-box{display:flex;gap:6px;flex-wrap:wrap;align-items:end;background:#f8fafc;padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px}
    .pf-mob-cards,.pf-mob-sync-bar{display:none}
    .pf-desk-tbl{display:block;width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}
    .pf-desk-tbl table{width:max-content;min-width:100%}
    .pf-cmt-cell{text-align:left!important;white-space:nowrap!important;padding:4px 8px!important;border-left:1px solid #e2e8f0;background:#fcfcfd}
    .pf-cmt-inp{width:100%;min-width:140px;border:1px solid transparent;background:transparent;font-size:11.5px;color:#1e293b;padding:3px 6px;border-radius:3px;outline:none;white-space:nowrap;overflow:visible}
    .pf-cmt-inp:hover{border-color:#cbd5e1;background:#fff}
    .pf-cmt-inp:focus{border-color:#009bb0;background:#fff;box-shadow:0 0 0 2px rgba(0,155,176,.14)}
    .pf-cmt-inp-mob{width:100%;border:1px solid #e2e8f0;background:#f8fafc;font-size:11.5px;color:#1e293b;padding:4px 7px;border-radius:4px;outline:none}
    .pf-cmt-inp-mob:focus{border-color:#009bb0;background:#fff}
    .pf-mcard{background:#fff;border:1px solid #dfe4ec;border-radius:6px;padding:7px 9px;margin-bottom:6px}
    .pf-mcard-top{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px}
    .pf-mcard-bars{display:grid;grid-template-columns:0.85fr 1.15fr;gap:5px;margin-bottom:5px;cursor:pointer}
    .pf-mcard-actions{display:flex;gap:5px}
    .pf-mcard-actions .btn{flex:1;padding:4px 6px;font-size:11px;text-align:center}
    .pf-edit-price{cursor:pointer;border-bottom:1px dashed #009bb0;padding:1px 4px;border-radius:3px;font-weight:700;color:#0f172a}
    .pf-edit-price:hover{background:#e0f2fe;color:#0369a1}
    .pf-pbar{position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:56px;height:18px;background:#f1f5f9;border:1px solid #10b981;border-radius:4px;overflow:hidden;padding:0 6px;vertical-align:middle}
    .pf-pbar-tp{min-width:126px}
    .pf-pbar-mob{width:100%;min-width:0;height:16px;display:flex;border-radius:3px}
    .pf-pbar-fill{position:absolute;left:0;top:0;bottom:0;z-index:1}
    .pf-pbar-lbl{position:relative;z-index:2;font-size:10.5px;font-weight:800;white-space:nowrap;line-height:1}
    @media(max-width:768px){
      .pf-desk-only,.pf-desk-tbl{display:none !important}
      .pf-mob-sync-bar{display:inline-flex !important;gap:4px;align-items:center}
      .pf-wrap{padding:6px 6px}
      .pf-kpi-grid,.pf-wgrid{grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px}
      .pf-kpi-grid .card{padding:7px 9px}
      .pf-mob-cards{display:block !important}
    }
  </style>
  <div class="scr-banner pf-desk-only" style="background:linear-gradient(90deg,#0f766e,#009bb0);padding:11px 14px">
    <h2 style="font-size:16px">💼 Portfolio &amp; Alarme (${ps.maxSlots} Slots × ${(100/Math.max(1,ps.maxSlots)).toFixed(1)}%)</h2>
    <p style="font-size:11px">Click pe prețul de Intrare (€) pentru prețul real și recalculare Target TP • Auto-Close doar la TP</p>
  </div>
  <div class="pf-cfg-bar pf-desk-only">
    <div class="pf-cfg-row">
      <div class="pf-cfg-inputs">
        <div class="sf-grp" style="width:105px"><label>Buget (€)</label><input type="number" id="pfBudgetInp" value="${ps.budgetEur}" step="500" onchange="updatePortfolioSettings()"></div>
        <div class="sf-grp" style="width:80px"><label>Slots</label><input type="number" id="pfSlotsInp" value="${ps.maxSlots}" min="1" max="100" onchange="updatePortfolioSettings()"></div>
        <div class="sf-grp" style="width:105px"><label>Scutire DE (€)</label><input type="number" id="pfTaxFreeInp" value="${ps.taxFreeEur}" step="500" onchange="updatePortfolioSettings()"></div>
        <div class="sf-grp" style="width:145px"><label>Push Telefon (Telegram)</label><input type="text" id="pfNtfyInp" value="${escapeHtmlAttr(ps.ntfyTopic||"")}" placeholder="TOKEN|CHAT_ID" onchange="updatePortfolioSettings()"></div>
        <label style="display:inline-flex;align-items:center;gap:5px;background:#eef2ff;border:1px solid #c7d2fe;padding:5px 8px;border-radius:5px;font-size:11px;color:#3730a3;font-weight:700;cursor:pointer"><input type="checkbox" id="pfAutoCloseChk" ${ps.autoClose ? "checked" : ""} onchange="updatePortfolioSettings()" style="accent-color:#4f46e5"> ⚡ Auto-Close TP</label>
        <button class="btn teal-solid" style="padding:5px 9px;font-size:11px" onclick="testPhoneAlarm()">🔔 Test Alarmă</button>
        <div style="display:inline-flex;gap:4px">
          <button class="btn ${hasGh ? "act" : ""}" style="padding:5px 9px;font-size:11px" onclick="${hasGh ? "manualSyncPortfolioNow(false)" : "setupPortfolioCloudSync()"}">${hasGh ? "🔄 Sync" : "☁️ Cloud"}</button>
          ${hasGh ? `<button class="btn" style="padding:5px 7px;font-size:11px" onclick="manualSyncPortfolioNow(true)">⬇ Pull</button>` : ""}
          <button class="btn" style="padding:5px 7px;font-size:11px" onclick="setupPortfolioCloudSync()">⚙️</button>
        </div>
      </div>
      <div class="pf-add-box">
        <div class="sf-grp" style="width:85px"><label>Symbol</label><input id="pfNewSym" placeholder="NVDA"></div>
        <div class="sf-grp" style="width:76px"><label>Dir</label><select id="pfNewDir"><option value="long">LONG</option><option value="short">SHORT</option></select></div>
        <div class="sf-grp" style="width:80px"><label>Sumă (€)</label><input type="number" id="pfNewAmt" value="${slotSizeEur.toFixed(0)}"></div>
        <div class="sf-grp" style="width:82px"><label>Intrare (€)</label><input type="number" id="pfNewEntryP" step="0.01" placeholder="Auto"></div>
        <div class="sf-grp" style="width:82px"><label>Target (€)</label><input type="number" id="pfNewTpP" step="0.01" placeholder="TP €"></div>
        <div class="sf-grp" style="width:122px"><label>End Date</label><input type="date" id="pfNewEndDt"></div>
        <button class="btn teal-solid" style="height:30px" onclick="addManualPortfolioPos()">+ Adaugă</button>
      </div>
    </div>
  </div>
  <div class="pf-wrap">
    <div class="pf-kpi-grid">
      <div class="card"><div style="font-size:10px;color:#64748b;font-weight:700">SLOTURI (${slotSizeEur.toFixed(0)} €)</div><div style="font-size:16px;font-weight:800;color:#0f172a;margin:1px 0">${ps.open.length}/${ps.maxSlots} <span style="font-size:11px;color:#009bb0">(${freeSlots} lib.)</span></div><div style="font-size:10.5px;color:#475569">Cash: <b style="color:#166534">${freeCash.toFixed(0)} €</b></div></div>
      <div class="card"><div style="font-size:10px;color:#64748b;font-weight:700">P&amp;L DESCHIS</div><div style="font-size:16px;font-weight:800;color:${unrealizedPnl>=0?"#009bb0":"#e0483e"};margin:1px 0">${(unrealizedPnl>=0?"+":"")+unrealizedPnl.toFixed(2)} €</div><div style="font-size:10.5px;color:#475569">TP: <b style="color:#166534">${tpHitCount}</b> • Exp: <b style="color:#e0483e">${dueCount}</b></div></div>
      <div class="card"><div style="font-size:10px;color:#64748b;font-weight:700">PROFIT NET DE</div><div style="font-size:16px;font-weight:800;color:${realizedPnl>=0?"#0f766e":"#e0483e"};margin:1px 0">${(netRealizedPnl>=0?"+":"")+netRealizedPnl.toFixed(2)} €</div><div style="font-size:10.5px;color:#475569">Scutire: <b>${Math.max(0, ps.taxFreeEur - Math.max(0, realizedPnl)).toFixed(0)} €</b></div></div>
      <div class="card"><div style="font-size:10px;color:#64748b;font-weight:700">ÎNCHISE</div><div style="font-size:16px;font-weight:800;color:#4f46e5;margin:1px 0">${ps.closed.length} <span style="font-size:11px">(${closedWinRate}%)</span></div><div style="font-size:10.5px"><button class="btn" style="padding:1px 6px;font-size:10px" onclick="expPortfolioCSV()">⬇ CSV</button></div></div>
    </div>
    ${buildSlotRotationCalendarHtml(enrichedOpen, todayIso)}
    <div class="card" style="margin-bottom:10px">
      <div class="ch">
        <b style="color:#0f172a;font-size:12.5px">🟢 Active (${visibleOpen.length}/${ps.maxSlots})</b>
        <span class="pf-desk-only">Click pe prețul de <b>Intrare (€)</b> pentru preț real • Cloud: ${hasGh ? "✅ " + ghCfg.repo : "⚠️ Local"}</span>
        <div class="pf-mob-sync-bar"><button class="btn ${hasGh ? "act" : ""}" style="padding:2px 7px;font-size:10.5px" onclick="${hasGh ? "manualSyncPortfolioNow(true)" : "setupPortfolioCloudSync()"}">${hasGh ? "🔄 Sync" : "☁️ Cloud"}</button><button class="btn" style="padding:2px 6px;font-size:10.5px" onclick="setupPortfolioCloudSync()">⚙️</button></div>
      </div>
      <div class="pf-mob-cards">${mobOpenHtml}</div>
      <div class="twrap pf-desk-tbl"><table id="pfOpenTbl"><thead><tr><th style="text-align:left">Symbol</th><th style="text-align:left">Companie</th><th>Dir</th><th>Sumă (€)</th><th>Data Intrare</th><th>End Date (Exit)</th><th style="text-align:center">Zile Rămase</th><th>Intrare (€)</th><th>Preț DB (€)</th><th style="text-align:center">Preț Actual / Target TP (€)</th><th>P&amp;L Est.</th><th>Status</th><th>Acțiune</th><th style="text-align:left">Comentarii</th></tr></thead><tbody>${deskOpenHtml}</tbody></table></div>
    </div>
    <div class="card">
      <div class="ch"><b style="color:#0f172a;font-size:12.5px">📜 Jurnal Închise (${ps.closed.length})</b><span>Apasă ✎ pentru prețul real</span></div>
      <div class="pf-mob-cards">${mobClosedHtml}</div>
      <div class="twrap pf-desk-tbl"><table id="pfClosedTbl"><thead><tr><th style="text-align:left">Symbol</th><th>Dir</th><th>Sumă (€)</th><th>Intrare</th><th>Ieșire</th><th>Preț Intrare</th><th>Preț Ieșire</th><th>Randament %</th><th>Profit / Pierdere (€)</th><th>Motiv</th><th></th><th style="text-align:left">Comentarii</th></tr></thead><tbody>${deskClosedHtml}</tbody></table></div>
    </div>
  </div>`;

  syncExcelCommentColumnWidth("#pfOpenTbl");
  syncExcelCommentColumnWidth("#pfClosedTbl");
}

setTimeout(async () => {
  await pullPortfolioFromGithub(false);
  runAutoCloseCheck();
  updatePortfolioTabBadge();
}, 900);
