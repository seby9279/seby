const PORTF_LS_KEY = "seasonax_portfolio_v1";
const PORTF_ALERTS_SENT_KEY = "seasonax_portfolio_alerts_sent_v1";
const PORTF_GH_CFG_KEY = "seasonax_4y_gh_cfg_v1";

const GH_API_BASE = ["https://api", "github", "com"].join(".") + "/repos/";
const GH_RAW_BASE = ["https://raw", "githubusercontent", "com"].join(".") + "/";
const NTFY_BASE   = ["https://ntfy", "sh"].join(".") + "/";

function getPortfolioState(){
  const def = {
    budgetEur: 30000,
    maxSlots: 20,
    taxFreeEur: 2000,
    autoClose: true,
    ntfyTopic: "",
    updatedAt: 0,
    open: [],
    closed: []
  };
  let local = null;
  try{
    local = JSON.parse(localStorage.getItem(PORTF_LS_KEY) || "null");
  }catch(e){}

  const remote = (typeof SAVED_PORTFOLIO_DATA !== "undefined" && SAVED_PORTFOLIO_DATA && typeof SAVED_PORTFOLIO_DATA === "object")
    ? SAVED_PORTFOLIO_DATA
    : null;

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
      return {
        repo: raw.repo.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, ""),
        token: raw.token.trim()
      };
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
    const headers = {
      "Authorization": "Bearer " + cfg.token,
      "Accept": "application/vnd.github+json"
    };
    let sha = null;
    const getRes = await fetch(apiUrl + "?t=" + Date.now(), { headers });
    if(getRes.ok){
      const j = await getRes.json();
      sha = j.sha;
    }
    const fileTxt = "var SAVED_PORTFOLIO_DATA = " + JSON.stringify(ps, null, 2) + ";\n";
    const bytes = new TextEncoder().encode(fileTxt);
    let bin = "";
    for(let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const b64 = btoa(bin);

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Sync portfolio positions",
        content: b64,
        ...(sha ? { sha } : {})
      })
    });
    if(putRes.ok){
      window.SAVED_PORTFOLIO_DATA = ps;
      if(badge){
        badge.style.background = "#dcfce7";
        badge.style.color = "#166534";
        badge.textContent = "☁️ Portfolio sincronizat PC ↔ Telefon!";
      }
      return true;
    } else {
      const errTxt = await putRes.text().catch(() => "");
      if(badge){
        badge.style.background = "#fee2e2";
        badge.style.color = "#991b1b";
        badge.textContent = "⚠️ GitHub HTTP " + putRes.status + " (verifică token/repo)";
      }
      console.warn("GitHub sync error:", putRes.status, errTxt);
    }
  }catch(e){
    if(badge){
      badge.style.background = "#fef3c7";
      badge.style.color = "#92400e";
      badge.textContent = "⚠️ Eroare rețea la sincronizare GitHub";
    }
  }
  return false;
}

async function fetchRemotePortfolioJson(cfg){
  let decoded = null;
  if(cfg.token){
    const apiUrl = GH_API_BASE + cfg.repo + "/contents/portfolio_data.js?t=" + Date.now();
    const res = await fetch(apiUrl, {
      headers: {
        "Authorization": "Bearer " + cfg.token,
        "Accept": "application/vnd.github+json"
      }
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
    const rawUrl = GH_RAW_BASE + cfg.repo + "/main/portfolio_data.js?t=" + Date.now();
    const rawRes = await fetch(rawUrl).catch(() => null);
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
    const remoteTs = Number(remote.updatedAt) || 0;
    const localTs = Number(local.updatedAt) || 0;
    const localEmpty = (!local.open || local.open.length === 0) && (!local.closed || local.closed.length === 0);
    const remoteHasData = (Array.isArray(remote.open) && remote.open.length > 0) || (Array.isArray(remote.closed) && remote.closed.length > 0);

    if(forceOverwrite || remoteTs > localTs || (localEmpty && remoteHasData)){
      window.SAVED_PORTFOLIO_DATA = remote;
      localStorage.setItem(PORTF_LS_KEY, JSON.stringify(remote));
      updatePortfolioTabBadge();
      if(document.getElementById("portfolioView")?.style.display !== "none"){
        renderPortfolioView();
      }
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
      if((ps.open && ps.open.length > 0) || (ps.closed && ps.closed.length > 0)){
        savePortfolioState(ps);
      }
    }
    renderPortfolioView();
  });
}

async function manualSyncPortfolioNow(forcePull){
  const cfg = getGithubSyncConfig();
  if(!cfg || !cfg.repo || !cfg.token){
    setupPortfolioCloudSync();
    return;
  }
  const badge = document.getElementById("statusBadge");
  if(badge){
    badge.style.background = "#e0f2fe";
    badge.style.color = "#0369a1";
    badge.textContent = "⏳ Sincronizez portofoliul cu GitHub...";
  }
  const pulled = await pullPortfolioFromGithub(!!forcePull);
  if(!pulled){
    await pushPortfolioToGithub(getPortfolioState());
  } else if(badge){
    badge.style.background = "#dcfce7";
    badge.style.color = "#166534";
    badge.textContent = "✅ Date încărcate din Cloud!";
  }
  renderPortfolioView();
}

function savePortfolioState(ps){
  ps.updatedAt = Date.now();
  try{
    localStorage.setItem(PORTF_LS_KEY, JSON.stringify(ps));
  }catch(e){}
  updatePortfolioTabBadge();
  pushPortfolioToGithub(ps);
}

async function requestPhoneAlarmsPermission(){
  if(!("Notification" in window)){
    alert("Browserul acestui telefon nu suportă notificări web directe. Folosește câmpul 'Push Telefon (ntfy.sh)' pentru alarme garantate pe telefon!");
    return;
  }
  const perm = await Notification.requestPermission();
  if(perm === "granted"){
    sendPhoneAlarmNotification("🔔 Alarme Activate!", "Vei primi notificări pe telefon când o poziție atinge Target TP sau ajunge la End Date.", "test_ok");
  } else {
    alert("Permisiunea pentru notificări a fost blocată. Activeaz-o din setările browserului sau folosește 'Push Telefon (ntfy.sh)'.");
  }
  renderPortfolioView();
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

  if("vibrate" in navigator){
    try{ navigator.vibrate([250, 120, 250]); }catch(e){}
  }

  if("Notification" in window && Notification.permission === "granted"){
    if("serviceWorker" in navigator && navigator.serviceWorker.controller){
      navigator.serviceWorker.ready.then(reg => {
        reg.showNotification(title, {
          body,
          tag: fullKey,
          vibrate: [250, 120, 250],
          requireInteraction: true
        });
      }).catch(() => {
        new Notification(title, { body, tag: fullKey });
      });
    } else {
      try{ new Notification(title, { body, tag: fullKey }); }catch(e){}
    }
  }

  const ps = getPortfolioState();
  if(ps.ntfyTopic && ps.ntfyTopic.trim()){
    const topic = ps.ntfyTopic.trim().replace(/[^a-zA-Z0-9_-]/g, "");
    if(topic){
      fetch(NTFY_BASE + encodeURIComponent(topic), {
        method: "POST",
        headers: { "Title": title, "Priority": "high", "Tags": "chart_with_upwards_trend,bell" },
        body
      }).catch(() => {});
    }
  }
}

function testPhoneAlarm(){
  sendPhoneAlarmNotification(
    "📈 Test Alarmă Portfolio",
    "Sistemul de alarme funcționează! Vei fi alertat la TP și la End Date.",
    "test_ok"
  );
  alert("Alarmă de test trimisă!");
}

function runAutoCloseCheck(){
  const ps = getPortfolioState();
  if(!ps.open.length) return 0;

  const todayIso = new Date().toISOString().slice(0, 10);
  const remainingOpen = [];
  let autoClosedCount = 0;

  ps.open.forEach(p => {
    const curEur = getLivePriceEurForSym(p.sym) || 0;
    const isTpHit = p.targetPriceEur > 0 && curEur > 0 && (
      p.dir === "short" ? curEur <= p.targetPriceEur : curEur >= p.targetPriceEur
    );
    const isExpired = p.endDate && p.endDate <= todayIso;
    const daysLeft = p.endDate ? Math.ceil((new Date(p.endDate) - new Date(todayIso)) / 86400000) : null;

    if(isTpHit){
      sendPhoneAlarmNotification(
        `🎯 TP ATINS: ${p.sym}`,
        `${p.sym} a atins ținta de ${p.targetPriceEur.toFixed(2)} € (Preț DB: ${curEur.toFixed(2)} €). Vinde pe finanzen.net zero!`,
        `tp_${p.id}`
      );
    } else if(isExpired){
      sendPhoneAlarmNotification(
        `⏰ EXPIRAT (END DATE): ${p.sym}`,
        `Perioada sezonieră pentru ${p.sym} s-a încheiat azi (${p.endDate}). Închide poziția!`,
        `exp_${p.id}`
      );
    } else if(daysLeft !== null && daysLeft >= 1 && daysLeft <= 2){
      sendPhoneAlarmNotification(
        `⏳ Expiră în ${daysLeft} zile: ${p.sym}`,
        `${p.sym} ajunge la End Date pe ${p.endDate}. Pregătește ieșirea!`,
        `soon_${p.id}`
      );
    }

    if(ps.autoClose && (isTpHit || isExpired)){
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
      badge.textContent = `⚡ Auto-Close: ${autoClosedCount} poziții închise automat!`;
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
  const ntfy = document.getElementById("pfNtfyInp");
  if(b > 0) ps.budgetEur = b;
  if(s >= 1 && s <= 100) ps.maxSlots = s;
  if(tf >= 0) ps.taxFreeEur = tf;
  if(ac) ps.autoClose = !!ac.checked;
  if(ntfy) ps.ntfyTopic = ntfy.value.trim();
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

function buildDaysBatteryHtml(daysLeft, entryDate, endDate, fullWidth){
  if(daysLeft === null || !endDate) return "—";
  let totalDays = 45;
  if(entryDate && endDate){
    const diff = Math.round((new Date(endDate) - new Date(entryDate)) / 86400000);
    if(diff > 0) totalDays = diff;
  }
  const elapsed = Math.max(0, totalDays - Math.max(0, daysLeft));
  const fillPct = daysLeft <= 0 ? 100 : Math.min(100, Math.max(8, Math.round((elapsed / Math.max(1, totalDays)) * 100)));

  let fillBg = "#a7f3d0";
  let borderCol = "#10b981";
  let txtCol = "#065f46";
  if(daysLeft <= 2){
    fillBg = "#fecaca";
    borderCol = "#ef4444";
    txtCol = "#991b1b";
  } else if(daysLeft <= 5){
    fillBg = "#fde68a";
    borderCol = "#f59e0b";
    txtCol = "#92400e";
  }
  const label = daysLeft < 0 ? `${daysLeft}d` : (daysLeft === 0 ? "AZI" : `${daysLeft}d`);
  return `<div class="pf-bat-wrap ${fullWidth ? "pf-bat-full" : ""}" style="border-color:${borderCol}" title="Timp scurs: ${fillPct}% (${label} rămase până la ${endDate})">
    <div class="pf-bat-fill" style="width:${fillPct}%;background:${fillBg}"></div>
    <span class="pf-bat-lbl" style="color:${txtCol}">${label}</span>
    <span class="pf-bat-cap" style="background:${borderCol}"></span>
  </div>`;
}

function buildPriceTpBatteryHtml(entryEur, curEur, tpEur, dir, fullWidth){
  if(!tpEur || tpEur <= 0) return "—";
  const curStr = curEur > 0 ? curEur.toFixed(2) : "—";
  const tpStr = tpEur.toFixed(2);
  const label = `${curStr} € / ${tpStr} €`;

  if(!entryEur || entryEur <= 0 || !curEur || curEur <= 0){
    return `<div class="pf-bat-wrap pf-bat-tp ${fullWidth ? "pf-bat-full" : ""}" style="border-color:#94a3b8">
      <div class="pf-bat-fill" style="width:0%;background:#e2e8f0"></div>
      <span class="pf-bat-lbl" style="color:#334155">${label}</span>
      <span class="pf-bat-cap" style="background:#94a3b8"></span>
    </div>`;
  }

  const isBelowEntry = dir === "short" ? (curEur > entryEur) : (curEur < entryEur);
  let fillPct = 0;
  let fillBg = "#bbf7d0";
  let borderCol = "#16a34a";
  let txtCol = "#14532d";

  if(isBelowEntry){
    const lossPct = Math.abs((curEur - entryEur) / entryEur) * 100;
    fillPct = Math.min(100, Math.max(15, Math.round(lossPct * 10)));
    fillBg = "#fecaca";
    borderCol = "#ef4444";
    txtCol = "#991b1b";
  } else {
    const totalDist = Math.abs(tpEur - entryEur);
    const curDist = Math.abs(curEur - entryEur);
    fillPct = totalDist > 0 ? Math.min(100, Math.max(8, Math.round((curDist / totalDist) * 100))) : 100;
    fillBg = fillPct >= 100 ? "#86efac" : "#bbf7d0";
    borderCol = "#16a34a";
    txtCol = "#14532d";
  }

  return `<div class="pf-bat-wrap pf-bat-tp ${fullWidth ? "pf-bat-full" : ""}" style="border-color:${borderCol}" title="Intrare: ${entryEur.toFixed(2)} € • Actual: ${curStr} € • Target TP: ${tpStr} €">
    <div class="pf-bat-fill" style="width:${fillPct}%;background:${fillBg}"></div>
    <span class="pf-bat-lbl" style="color:${txtCol}">${label}</span>
    <span class="pf-bat-cap" style="background:${borderCol}"></span>
  </div>`;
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

  const notifGranted = ("Notification" in window) && Notification.permission === "granted";
  const ghCfg = getGithubSyncConfig();
  const hasGh = !!(ghCfg && ghCfg.repo && ghCfg.token);

  el.innerHTML = `
  <style>
    .pf-wrap{max-width:1400px;margin:0 auto;padding:10px 12px}
    .pf-kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px}
    .pf-cfg-bar{background:#fff;border-bottom:1px solid #e2e8f0;padding:10px 16px;border-left:4px solid #0f766e}
    .pf-cfg-row{display:flex;gap:10px;flex-wrap:wrap;align-items:end;justify-content:space-between}
    .pf-cfg-inputs{display:flex;gap:8px;flex-wrap:wrap;align-items:end}
    .pf-add-box{display:flex;gap:6px;flex-wrap:wrap;align-items:end;background:#f8fafc;padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px}
    .pf-mob-cards{display:none}
    .pf-desk-tbl{display:block}
    .pf-mcard{background:#fff;border:1px solid #dfe4ec;border-radius:8px;padding:11px 12px;margin-bottom:9px;box-shadow:0 1px 3px rgba(15,23,42,.04)}
    .pf-mcard-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}
    .pf-mcard-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px 10px;font-size:11.5px;background:#f8fafc;padding:8px;border-radius:6px;margin:7px 0;align-items:center}
    .pf-mcard-actions{display:flex;gap:6px;margin-top:8px}
    .pf-mcard-actions .btn{flex:1;padding:7px 8px;font-size:12px;text-align:center}
    .pf-foot-note{margin-top:12px;padding:8px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:11px;color:#475569;text-align:center;line-height:1.4}

    .pf-bat-wrap{position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:64px;height:22px;background:#f1f5f9;border:1.5px solid #10b981;border-radius:5px;overflow:visible;padding:0 7px;vertical-align:middle}
    .pf-bat-tp{min-width:138px}
    .pf-bat-full{width:100%;display:flex}
    .pf-bat-fill{position:absolute;left:0;top:0;bottom:0;border-radius:3px 0 0 3px;transition:width .35s ease;z-index:1}
    .pf-bat-lbl{position:relative;z-index:2;font-size:11px;font-weight:800;white-space:nowrap}
    .pf-bat-cap{position:absolute;right:-4px;top:5px;bottom:5px;width:3px;border-radius:0 2px 2px 0}

    @media(max-width:768px){
      .pf-wrap{padding:8px 8px}
      .pf-kpi-grid{grid-template-columns:1fr 1fr;gap:8px}
      .pf-cfg-bar{padding:10px 10px}
      .pf-cfg-inputs{width:100%}
      .pf-cfg-inputs .sf-grp{flex:1 1 30%;min-width:90px}
      .pf-add-box{width:100%}
      .pf-add-box .sf-grp{flex:1 1 45%;min-width:110px}
      .pf-add-box .btn{width:100%;height:34px;font-size:13px}
      .pf-desk-tbl{display:none !important}
      .pf-mob-cards{display:block !important}
    }
  </style>

  <div class="scr-banner" style="background:linear-gradient(90deg,#0f766e,#009bb0);padding:14px 16px">
    <h2 style="font-size:17px">💼 Portfolio &amp; Alarme (${ps.maxSlots} Slots × ${(100/Math.max(1,ps.maxSlots)).toFixed(1)}%)</h2>
    <p style="font-size:11.5px">Sincronizat automat PC ↔ Telefon • Auto-Close la TP / End Date • Scutire DE: ${ps.taxFreeEur.toFixed(0)} €/an</p>
  </div>

  <div class="pf-cfg-bar">
    <div class="pf-cfg-row">
      <div class="pf-cfg-inputs">
        <div class="sf-grp" style="width:105px">
          <label>Buget (€)</label>
          <input type="number" id="pfBudgetInp" value="${ps.budgetEur}" step="500" onchange="updatePortfolioSettings()">
        </div>
        <div class="sf-grp" style="width:80px">
          <label>Slots</label>
          <input type="number" id="pfSlotsInp" value="${ps.maxSlots}" min="1" max="100" onchange="updatePortfolioSettings()">
        </div>
        <div class="sf-grp" style="width:105px">
          <label>Scutire DE (€)</label>
          <input type="number" id="pfTaxFreeInp" value="${ps.taxFreeEur}" step="500" onchange="updatePortfolioSettings()">
        </div>
        <div class="sf-grp" style="width:145px">
          <label>Push Telefon (ntfy.sh)</label>
          <input type="text" id="pfNtfyInp" value="${(ps.ntfyTopic||"").replace(/"/g,"&quot;")}" placeholder="ex: seby-alerts-92" onchange="updatePortfolioSettings()">
        </div>
        <label style="display:inline-flex;align-items:center;gap:5px;background:#eef2ff;border:1px solid #c7d2fe;padding:6px 9px;border-radius:5px;font-size:11.5px;color:#3730a3;font-weight:700;cursor:pointer">
          <input type="checkbox" id="pfAutoCloseChk" ${ps.autoClose ? "checked" : ""} onchange="updatePortfolioSettings()" style="accent-color:#4f46e5">
          ⚡ Auto-Close TP/End
        </label>
        <button class="btn ${notifGranted ? "act" : "teal-solid"}" style="padding:6px 10px;font-size:11.5px" onclick="${notifGranted ? "testPhoneAlarm()" : "requestPhoneAlarmsPermission()"}">
          ${notifGranted ? "🔔 Test Alarmă" : "🔔 Activează Alarme"}
        </button>
        <div style="display:inline-flex;gap:4px;flex-wrap:wrap">
          <button class="btn ${hasGh ? "act" : ""}" style="padding:6px 10px;font-size:11.5px" onclick="${hasGh ? "manualSyncPortfolioNow(false)" : "setupPortfolioCloudSync()"}" title="Sincronizează pozițiile între PC și Telefon">
            ${hasGh ? "🔄 Sync PC↔Telefon" : "☁️ Conectează Cloud"}
          </button>
          ${hasGh ? `<button class="btn" style="padding:6px 8px;font-size:11.5px" onclick="manualSyncPortfolioNow(true)" title="Forțează încărcarea pozițiilor de pe PC/Cloud">⬇ Trage din Cloud</button>` : ""}
          <button class="btn" style="padding:6px 8px;font-size:11.5px" onclick="setupPortfolioCloudSync()" title="Setează repo/token GitHub">⚙️</button>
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
      <div class="card">
        <div style="font-size:10.5px;color:#64748b;font-weight:700">SLOTURI (${slotSizeEur.toFixed(0)} € / buc)</div>
        <div style="font-size:18px;font-weight:800;color:#0f172a;margin:2px 0">${ps.open.length} / ${ps.maxSlots} <span style="font-size:11.5px;color:#009bb0">(${freeSlots} libere)</span></div>
        <div style="font-size:11px;color:#475569">Cash liber: <b style="color:#166534">${freeCash.toFixed(0)} €</b></div>
      </div>
      <div class="card">
        <div style="font-size:10.5px;color:#64748b;font-weight:700">P&amp;L DESCHIS</div>
        <div style="font-size:18px;font-weight:800;color:${unrealizedPnl>=0?"#009bb0":"#e0483e"};margin:2px 0">${(unrealizedPnl>=0?"+":"")+unrealizedPnl.toFixed(2)} €</div>
        <div style="font-size:11px;color:#475569">TP: <b style="color:#166534">${tpHitCount}</b> • Expirate: <b style="color:#e0483e">${dueCount}</b></div>
      </div>
      <div class="card">
        <div style="font-size:10.5px;color:#64748b;font-weight:700">PROFIT REALIZAT (NET DE)</div>
        <div style="font-size:18px;font-weight:800;color:${realizedPnl>=0?"#0f766e":"#e0483e"};margin:2px 0">${(netRealizedPnl>=0?"+":"")+netRealizedPnl.toFixed(2)} €</div>
        <div style="font-size:11px;color:#475569">Scutire rămasă: <b>${Math.max(0, ps.taxFreeEur - Math.max(0, realizedPnl)).toFixed(0)} €</b></div>
      </div>
      <div class="card">
        <div style="font-size:10.5px;color:#64748b;font-weight:700">TRADES ÎNCHISE</div>
        <div style="font-size:18px;font-weight:800;color:#4f46e5;margin:2px 0">${ps.closed.length} <span style="font-size:11.5px">(${closedWinRate}% Win)</span></div>
        <div style="font-size:11px"><button class="btn" style="padding:2px 7px;font-size:10.5px" onclick="expPortfolioCSV()">⬇ Export CSV</button></div>
      </div>
    </div>

    <div class="card" style="margin-bottom:12px">
      <div class="ch"><b style="color:#0f172a;font-size:13px">🟢 Poziții Active (${ps.open.length} / ${ps.maxSlots})</b><span>Cloud: ${hasGh ? "✅ Conectat (" + ghCfg.repo + ")" : "⚠️ Doar local"}</span></div>

      <div class="pf-mob-cards">
        ${enrichedOpen.length === 0 ? `<div style="text-align:center;padding:16px;color:#64748b">Nu ai poziții active. Apasă <b>⬇ Trage din Cloud</b> sau <b>+ Buy</b>!</div>` :
        enrichedOpen.map(p => {
          const statusBadge = p.isTpHit
            ? `<span style="background:#dcfce7;color:#166534;padding:2px 7px;border-radius:4px;font-weight:800;font-size:11px">🎯 TP ATINS</span>`
            : (p.isExpired
              ? `<span style="background:#fee2e2;color:#991b1b;padding:2px 7px;border-radius:4px;font-weight:800;font-size:11px">⏰ EXPIRAT</span>`
              : `<span style="background:#e0f2fe;color:#0369a1;padding:2px 7px;border-radius:4px;font-weight:700;font-size:11px">⏳ În derulare</span>`);
          const chartUrl = `?sym=${encodeURIComponent(p.sym)}${p.sDoy!==undefined?`&s=${p.sDoy}&e=${p.eDoy}&dir=${p.dir}`:""}`;
          const daysBat = buildDaysBatteryHtml(p.daysLeft, p.entryDate, p.endDate, true);
          const tpBat = buildPriceTpBatteryHtml(p.entryPriceEur, p.curEur, p.targetPriceEur, p.dir, true);
          return `<div class="pf-mcard">
            <div class="pf-mcard-top">
              <div>
                <a href="${chartUrl}" target="_blank" style="font-size:16px;font-weight:800;color:#009bb0;text-decoration:none">${p.sym}</a>
                <span style="font-size:11px;font-weight:800;margin-left:5px;color:${p.dir==="long"?"#009bb0":"#e0483e"}">${p.dir.toUpperCase()}</span>
                <div style="font-size:11px;color:#64748b">${p.name}</div>
              </div>
              <div style="text-align:right">
                ${statusBadge}
                <div class="${p.curPnl>=0?"pos":"neg"}" style="font-size:13px;margin-top:3px"><b>${(p.curPct>=0?"+":"")+p.curPct.toFixed(2)}% (${(p.curPnl>=0?"+":"")+p.curPnl.toFixed(1)} €)</b></div>
              </div>
            </div>
            <div class="pf-mcard-grid">
              <div>Sumă: <b>${p.investedEur.toFixed(0)} €</b></div>
              <div>Intrare: <b>${p.entryPriceEur > 0 ? p.entryPriceEur.toFixed(2) + " €" : "—"}</b></div>
              <div>End Date: <b>${p.endDate}</b></div>
              <div>Zile Rămase: ${daysBat}</div>
              <div style="grid-column:1 / -1">
                <div style="font-size:10.5px;color:#64748b;margin-bottom:3px">Preț Actual / Target TP:</div>
                ${tpBat}
              </div>
            </div>
            <div class="pf-mcard-actions">
              <button class="btn teal-solid" onclick="closePortfolioPosition('${p.id}')">✔ Vinde</button>
              <button class="btn" onclick="editOpenPosition('${p.id}')">✎ Edit</button>
              <button class="btn" style="color:#e0483e;flex:0.4" onclick="deleteOpenPosition('${p.id}')">✕</button>
            </div>
          </div>`;
        }).join("")}
      </div>

      <div class="twrap pf-desk-tbl">
        <table>
          <thead>
            <tr>
              <th style="text-align:left">Symbol</th>
              <th style="text-align:left">Companie</th>
              <th>Dir</th>
              <th>Sumă (€)</th>
              <th>Data Intrare</th>
              <th>End Date (Exit)</th>
              <th style="text-align:center">Zile Rămase</th>
              <th>Intrare (€)</th>
              <th>Preț DB (€)</th>
              <th style="text-align:center">Preț Actual / Target TP (€)</th>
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
              const daysBat = buildDaysBatteryHtml(p.daysLeft, p.entryDate, p.endDate, false);
              const tpBat = buildPriceTpBatteryHtml(p.entryPriceEur, p.curEur, p.targetPriceEur, p.dir, false);
              const chartUrl = `?sym=${encodeURIComponent(p.sym)}${p.sDoy!==undefined?`&s=${p.sDoy}&e=${p.eDoy}&dir=${p.dir}`:""}`;
              return `<tr>
                <td style="text-align:left"><a href="${chartUrl}" target="_blank" style="color:#009bb0;font-weight:800;text-decoration:none">${p.sym}</a></td>
                <td style="text-align:left">${p.name}</td>
                <td><b style="color:${p.dir==="long"?"#009bb0":"#e0483e"}">${p.dir.toUpperCase()}</b></td>
                <td><b>${p.investedEur.toFixed(0)} €</b></td>
                <td>${p.entryDate}</td>
                <td><b>${p.endDate}</b></td>
                <td style="text-align:center">${daysBat}</td>
                <td>${p.entryPriceEur > 0 ? p.entryPriceEur.toFixed(2) + " €" : "—"}</td>
                <td>${p.curEur > 0 ? p.curEur.toFixed(2) + " €" : "—"}</td>
                <td style="text-align:center">${tpBat}</td>
                <td class="${p.curPnl>=0?"pos":"neg"}">${(p.curPct>=0?"+":"")+p.curPct.toFixed(2)}% (${(p.curPnl>=0?"+":"")+p.curPnl.toFixed(1)} €)</td>
                <td>${statusBadge}</td>
                <td>
                  <button class="btn teal-solid" style="padding:3px 7px;font-size:11px" onclick="closePortfolioPosition('${p.id}')">✔ Vinde</button>
                  <button class="btn" style="padding:3px 6px;font-size:11px" onclick="editOpenPosition('${p.id}')" title="Editează">✎</button>
                  <button class="btn" style="padding:3px 6px;font-size:11px;color:#e0483e" onclick="deleteOpenPosition('${p.id}')" title="Șterge">✕</button>
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="ch"><b style="color:#0f172a;font-size:13px">📜 Jurnal Tranzacții Închise (${ps.closed.length})</b><span>Apasă ✎ pentru a corecta prețul real de pe finanzen.net zero</span></div>

      <div class="pf-mob-cards">
        ${ps.closed.length === 0 ? `<div style="text-align:center;padding:12px;color:#64748b">Nicio tranzacție închisă încă.</div>` :
        ps.closed.map(c => `<div class="pf-mcard">
          <div class="pf-mcard-top">
            <div><b style="font-size:15px">${c.sym}</b> <span style="font-size:11px;color:#64748b">(${c.dir.toUpperCase()} • ${c.investedEur.toFixed(0)} €)</span></div>
            <div class="${c.pnlEur>=0?"pos":"neg"}" style="font-size:13.5px"><b>${(c.retPct>=0?"+":"")+c.retPct.toFixed(2)}% (${(c.pnlEur>=0?"+":"")+c.pnlEur.toFixed(2)} €)</b></div>
          </div>
          <div style="font-size:11px;color:#475569">${c.entryDate} → ${c.exitDate} • ${c.entryPriceEur.toFixed(2)} € → ${c.exitPriceEur.toFixed(2)} € • <b>${c.reason}</b></div>
          <div class="pf-mcard-actions">
            <button class="btn" onclick="editClosedPosition('${c.id}')">✎ Corectează Preț</button>
            <button class="btn" style="color:#94a3b8;flex:0.4" onclick="deleteClosedPosition('${c.id}')">🗑</button>
          </div>
        </div>`).join("")}
      </div>

      <div class="twrap pf-desk-tbl">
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
                <button class="btn" style="padding:2px 5px;font-size:10px" onclick="editClosedPosition('${c.id}')" title="Editează">✎</button>
                <button class="btn" style="padding:2px 5px;font-size:10px;color:#94a3b8" onclick="deleteClosedPosition('${c.id}')" title="Șterge">🗑</button>
              </td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="pf-foot-note">
      🔔 <b>Alarme push pe telefon:</b> Instalează aplicația gratuită <b>ntfy</b>, abonează-te la un topic unic (ex. <code>seby-alerts-92</code>), scrie-l sus în <b>Push Telefon (ntfy.sh)</b> și apasă <b>Activează Alarme</b>.
    </div>
  </div>
  `;
}

setTimeout(async () => {
  await pullPortfolioFromGithub(false);
  runAutoCloseCheck();
  updatePortfolioTabBadge();
}, 900);
