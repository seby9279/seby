(function(){
  const styleBlock = '<style>' +
    ':root{--bg:#f3f5f8;--card:#fff;--bdr:#dfe4ec;--txt:#1e293b;--mut:#64748b;--teal:#009bb0;--red:#e0483e;--alp:#4f46e5}' +
    '*{box-sizing:border-box;margin:0;padding:0}' +
    'html,body{max-width:100%;overflow-x:hidden}' +
    'body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--txt);font-size:12px;user-select:none;-webkit-text-size-adjust:100%}' +
    '.top{min-height:44px;background:var(--card);border-bottom:1px solid var(--bdr);display:flex;align-items:center;justify-content:space-between;padding:5px 16px;gap:10px;flex-wrap:wrap;position:sticky;top:0;z-index:90}' +
    '.top-l{display:flex;align-items:center;gap:12px;flex-wrap:wrap;flex:1;min-width:0}' +
    '.top-brand-row{display:flex;align-items:center;justify-content:space-between;gap:10px}' +
    '.mob-burger{display:none;background:#fff;border:1px solid #d5dce6;border-radius:6px;padding:6px 10px;font-size:16px;font-weight:700;color:#334155;cursor:pointer;line-height:1}' +
    '.top-nav-links{display:flex;align-items:center;gap:12px;flex-wrap:wrap}' +
    '.main-tabs-strip{display:flex!important;align-items:center;gap:8px;flex-wrap:nowrap}' +
    '.logo{font-weight:800;font-size:17px;color:#0f172a;letter-spacing:-.5px;cursor:pointer;white-space:nowrap}.logo span{color:var(--teal);font-weight:800}' +
    '.nav-tab{background:none;border:none;font-size:12.5px;font-weight:600;color:#475569;cursor:pointer;padding:6px 6px;border-bottom:2px solid transparent;white-space:nowrap}' +
    '.nav-tab:hover{color:var(--teal)}.nav-tab.active{color:#0f172a;border-bottom-color:var(--teal)}' +
    '.pop-wrap{position:relative;display:inline-block}' +
    '.pop-menu{display:none;position:absolute;left:0;top:34px;background:#fff;border:1px solid #cbd5e1;border-radius:6px;box-shadow:0 16px 38px rgba(15,23,42,.22);z-index:120;padding:16px 20px;width:680px;max-width:95vw}' +
    '.pop-menu.open{display:block}' +
    '.pop-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}' +
    '@media(max-width:680px){.pop-grid{grid-template-columns:repeat(2,1fr);gap:12px}}' +
    '.pop-col h4{font-size:11px;font-weight:600;color:#94a3b8;margin-bottom:9px;letter-spacing:.2px}' +
    '.pop-item{padding:5px 6px;border-radius:4px;font-size:12.5px;font-weight:700;color:#1e293b;cursor:pointer;transition:all .12s;white-space:nowrap}' +
    '.pop-item:hover{background:#e6f7f9;color:#009bb0}' +
    '.srch{display:flex;align-items:center;gap:6px;background:#eef2f6;border:1px solid #d5dce6;border-radius:6px;padding:4px 10px}' +
    '.srch-ico{color:#009bb0;font-weight:800;font-size:13px}' +
    '.srch select,.srch input{border:none;background:transparent;font-size:12.5px;font-weight:600;color:#334155;outline:none}' +
    '.srch input{width:205px}' +
    '.sub{background:var(--card);border-bottom:1px solid var(--bdr);padding:8px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;position:relative;width:100%}' +
    '.ttl{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}' +
    '.ttl h1{font-size:18px;font-weight:700;color:#0f172a}' +
    '.ttl-sym{font-size:14px;color:#64748b;font-weight:500;margin-right:2px}' +
    '.meta-pills{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap}' +
    '.meta-pill{background:#f8fafc;border:1px solid #d5dce6;border-radius:4px;padding:2px 7px;font-size:11px;font-weight:500;color:#475569;line-height:1.3}' +
    '.ctrls{display:flex;gap:6px;align-items:center;flex-wrap:wrap;position:relative;min-width:0}' +
    '.btn{background:#fff;border:1px solid #d5dce6;padding:4px 9px;border-radius:4px;font-size:11.5px;font-weight:600;color:#334155;cursor:pointer}' +
    '.btn:hover{border-color:var(--teal);color:var(--teal)}.btn.act{background:#e6f7f9;border-color:var(--teal);color:var(--teal)}' +
    '.btn.teal-solid{background:var(--teal);border-color:var(--teal);color:#fff}' +
    '.btn-shift-big{min-width:44px;min-height:34px;padding:6px 14px;font-size:15px;font-weight:800;display:inline-flex;align-items:center;justify-content:center}' +
    '.btn-lock-big{padding:7px 15px;min-height:36px;font-size:13px;font-weight:800;border-radius:6px;display:none;align-items:center;justify-content:center;gap:6px;cursor:pointer;transition:all .15s;box-shadow:0 2px 6px rgba(15,23,42,.08)}' +
    '.btn-lock-big.android-visible{display:inline-flex}' +
    '.btn-lock-big.locked{background:#fee2e2;border:2px solid #ef4444;color:#991b1b}' +
    '.btn-lock-big.unlocked{background:#dcfce7;border:2px solid #16a34a;color:#166534}' +
    '.flt-bar.yrs-locked{opacity:.72;background:#f8fafc}' +
    '.flt-bar.yrs-locked .yr-list{pointer-events:none}' +
    '.flt-bar.yrs-locked .yr-act-lnk{pointer-events:none;opacity:.45}' +
    '.mchart.chart-locked{cursor:default;touch-action:pan-y pan-x}' +
    '.cyc-strip{display:inline-flex;align-items:center;gap:6px;background:#f8fafc;border:1px solid #d5dce6;border-radius:5px;padding:3px 9px;flex-wrap:wrap;max-width:100%}' +
    '.cyc-strip-lbl{font-size:11px;font-weight:600;color:#334155}' +
    '.cyc-strip select{border:1px solid #cbd5e1;background:#fff;border-radius:4px;padding:2px 6px;font-size:11.5px;font-weight:700;color:#0f172a;cursor:pointer;outline:none}' +
    '.cyc-strip select:hover{border-color:var(--teal)}' +
    '.cyc-opt{cursor:pointer;font-size:11.5px;color:#64748b;font-weight:400;padding:1px 4px;border-radius:3px;transition:color .15s}' +
    '.cyc-opt:hover{color:var(--teal);text-decoration:underline}' +
    '.cyc-opt.active{font-weight:800;color:#0e7490;background:#e6f7f9;border:1px solid #bae6fd}' +
    '.dr-pop{display:none;position:absolute;right:0;top:36px;background:#fff;border:1px solid #cbd5e1;border-radius:5px;box-shadow:0 12px 30px rgba(15,23,42,.18);z-index:60;width:540px;max-width:95vw}' +
    '.dr-pop.open{display:block}.dr-head{padding:8px 12px;border-bottom:1px solid #e2e8f0;text-align:center;font-weight:600;color:#334155}' +
    '.dr-body{display:grid;grid-template-columns:1fr 1fr 125px}.cal-col{padding:10px;border-right:1px solid #e2e8f0}' +
    '.cal-nav{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;gap:4px}' +
    '.cal-nav button{background:none;border:none;color:#64748b;cursor:pointer;font-weight:700;padding:2px 5px}' +
    '.cal-nav select{border:1px solid #d5dce6;border-radius:3px;padding:2px 4px;font-size:11.5px;width:100%}' +
    '.cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center;font-size:11px;margin-top:6px}' +
    '.cal-day{padding:4px 0;border-radius:3px;cursor:pointer}.cal-day:hover{background:#e2e8f0}.cal-day.sel{background:var(--teal);color:#fff;font-weight:700}' +
    '.dr-side{padding:10px;display:flex;flex-direction:column;justify-content:space-between}' +
    '.dr-presets div{padding:5px 8px;cursor:pointer;border-radius:3px;text-align:center}.dr-presets div:hover{background:#f1f5f9;color:var(--teal);font-weight:600}' +
    '.dr-btns{display:flex;flex-direction:column;gap:5px}.btn-apply{background:var(--teal);color:#fff;border:none;padding:6px;border-radius:4px;font-weight:600;cursor:pointer}' +
    '.btn-cancel{background:#fff;color:var(--teal);border:1px solid var(--teal);padding:5px;border-radius:4px;font-weight:600;cursor:pointer}' +
    '.pat-pop{display:none;position:absolute;right:0;top:46px;background:#fff;border:1px solid #cbd5e1;border-radius:6px;box-shadow:0 14px 34px rgba(15,23,42,.22);z-index:75;width:430px;max-width:95vw;padding:12px}' +
    '.pat-pop.open{display:block}' +
    '.pat-cols{display:grid;grid-template-columns:1fr 1fr;gap:12px}' +
    '.pat-box{border:1px solid #e2e8f0;border-radius:5px;padding:8px;background:#fafbfc}' +
    '.pat-dow{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:9.5px;font-weight:700;color:#94a3b8;margin-top:4px}' +
    '.pat-foot{margin-top:10px;display:flex;justify-content:center;gap:8px}' +
    '.flt-bar{display:block;background:#fff;border-bottom:1px solid var(--bdr);padding:7px 16px;font-size:11.5px;color:#475569;width:100%}' +
    '.flt-row1{display:none;gap:24px;flex-wrap:wrap;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid #f1f5f9}' +
    '.flt-bar.open .flt-row1{display:flex}' +
    '.flt-grp b{display:block;color:#334155;margin-bottom:3px;font-size:11px}' +
    '.flt-lnk{cursor:pointer;margin-right:8px;color:#64748b}.flt-lnk:hover,.flt-lnk.on{color:var(--teal);font-weight:700;text-decoration:underline}' +
    '.yr-list{display:flex;flex-wrap:wrap;gap:6px 10px;margin-top:4px;max-height:84px;overflow-y:auto;padding:2px 0}' +
    '.yr-item{display:inline-flex;align-items:center;gap:3px;cursor:pointer;font-size:11px;min-width:48px;color:#334155}' +
    '.yr-item input{accent-color:#009bb0;cursor:pointer}' +
    '.grid{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:10px;padding:10px 14px;max-width:1900px;margin:0 auto;width:100%}' +
    '@media(max-width:1100px){.grid{grid-template-columns:minmax(0,1fr)}}' +
    '.card{background:var(--card);border:1px solid var(--bdr);border-radius:5px;padding:10px 12px;min-width:0;max-width:100%}' +
    '.ch{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:11.5px;color:var(--mut);font-weight:500;flex-wrap:wrap;gap:6px}' +
    '.lcol{display:flex;flex-direction:column;gap:10px;min-width:0;width:100%}' +
    '.mchart{width:100%;max-width:100%;height:335px;position:relative;cursor:crosshair;touch-action:pan-y;overflow:visible}' +
    '.mchart svg,.schart svg{display:block;width:100%!important;max-width:100%!important;height:100%!important}' +
    '.tip{position:absolute;pointer-events:none;display:none;background:#1e293b;color:#fff;padding:4px 8px;border-radius:3px;font-size:10.5px;font-weight:700;z-index:15;white-space:nowrap}' +
    '.sgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;min-width:0;width:100%}' +
    '.schart{width:100%;max-width:100%;height:175px;overflow:visible}' +
    '.twrap{width:100%;max-width:100%;overflow-x:auto;overflow-y:auto;max-height:460px;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;border:1px solid #e2e8f0;border-radius:4px}' +
    'table{width:100%;border-collapse:collapse;text-align:right;font-size:11.5px}' +
    'th{background:#f8fafc;color:#475569;font-weight:700;padding:7px 8px;border-bottom:1px solid var(--bdr);position:sticky;top:0;white-space:nowrap}' +
    'th:first-child,td:first-child{text-align:left}td{padding:6px 8px;border-bottom:1px solid #f1f5f9;color:#334155;white-space:nowrap}' +
    'tr:hover td{background:#f1f5f9!important}.pos{color:var(--teal);font-weight:600}.neg{color:var(--red);font-weight:600}' +
    '.rcol{display:flex;flex-direction:column;gap:8px;position:relative;min-width:0;width:100%}' +
    '.dnav{display:flex;align-items:center;justify-content:space-between;background:var(--teal);color:#fff;border-radius:6px;overflow:hidden;min-height:42px}' +
    '.dnav button{background:rgba(0,0,0,.16);border:none;color:#fff;font-weight:800;font-size:16px;padding:10px 18px;min-width:52px;cursor:pointer;line-height:1}' +
    '.dnav button:hover,.dnav button:active{background:rgba(0,0,0,.28)}' +
    '.dnav span{font-weight:700;font-size:13px;cursor:pointer;padding:8px 10px;flex:1;text-align:center}' +
    '.dnav span:hover{text-decoration:underline}' +
    '.dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:4px}' +
    '.rec-card{margin-top:8px;border:1.5px solid #bae6fd;background:linear-gradient(180deg,#f0fdfa,#f5f7ff);border-radius:6px;padding:8px}' +
    '.rec-hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;padding-bottom:4px;border-bottom:1px solid #e2e8f0}' +
    '.rec-pill{background:#009bb0;color:#fff;font-weight:800;font-size:10.5px;padding:2px 7px;border-radius:4px;letter-spacing:.3px}' +
    '.rec-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;text-align:center}' +
    '.rec-box{background:#fff;border-radius:5px;padding:6px 5px;border:1px solid #e2e8f0}' +
    '.rec-box-avg{margin-top:6px;background:#fff;border-radius:5px;padding:6px 8px;border:1.5px solid #99f6e4;text-align:center}' +
    '.rec-big{font-size:17px;font-weight:800;line-height:1.15;margin:2px 0}' +
    '.rec-prob{font-size:10.5px;font-weight:700;color:#334155;margin-top:2px}' +
    '.pat4y-wrap{margin-top:8px;border-top:1px solid #e2e8f0;padding-top:8px}' +
    '.pat4y-hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:4px}' +
    '.pat4y-tabs{display:flex;gap:3px;margin-bottom:7px;flex-wrap:wrap}' +
    '.p4y-tab{flex:1;padding:4px 4px;font-size:10.5px;font-weight:700;border:1px solid #cbd5e1;background:#f8fafc;color:#475569;border-radius:4px;cursor:pointer;text-align:center}' +
    '.p4y-tab.act{background:#009bb0;color:#fff;border-color:#009bb0}' +
    '.pat4y-list{display:flex;flex-direction:column;gap:7px;max-height:560px;overflow-y:auto;padding-right:2px}' +
    '.pat4y-item{background:#fff;border:1px solid #dfe4ec;border-radius:5px;padding:7px 8px 6px;cursor:pointer;transition:all .15s;text-align:center}' +
    '.pat4y-item:hover{border-color:#009bb0;background:#f0fdfa;transform:translateY(-1px);box-shadow:0 3px 8px rgba(0,155,176,.12)}' +
    '.pat4y-item.active-pat{border:1.5px solid #009bb0;background:#e6f7f9}' +
    '.pat4y-date{font-size:12px;font-weight:700;color:#009bb0;margin-top:3px}' +
    '.pat4y-meta{display:flex;justify-content:space-between;align-items:center;font-size:10.5px;color:#475569;margin-top:4px;padding-top:4px;border-top:1px dashed #e2e8f0}' +
    '.badge{font-size:11px;padding:3px 8px;border-radius:4px;background:#dcfce7;color:#166534;font-weight:600}' +
    '.scr-view{display:block;width:100%;max-width:100%}.scr-banner{background:linear-gradient(90deg,#00899c,#00a6bc);color:#fff;padding:18px 24px}' +
    '.scr-banner h2{font-size:19px;font-weight:600;margin-bottom:4px}.scr-banner p{font-size:12px;opacity:.92}' +
    '.scr-sx-wrap{background:#fff;border-bottom:1px solid #e2e8f0;padding:10px 24px 12px;border-left:4px solid var(--teal)}' +
    '.scr-filters{display:grid;grid-template-columns:repeat(7,minmax(120px,1fr));gap:10px;align-items:end;margin-top:6px}' +
    '.scr-alpha-bar{background:#f5f7ff;border-bottom:1px solid var(--bdr);padding:9px 24px;border-left:4px solid var(--alp);display:flex;gap:14px;flex-wrap:wrap;align-items:center;font-size:11.5px;color:#334155}' +
    '.scr-alpha-bar select{padding:4px 7px;border:1px solid #c7d2fe;border-radius:4px;font-size:11.5px;background:#fff;color:#1e293b}' +
    '.tag-sx{display:inline-block;background:#e6f7f9;color:#00899c;border:1px solid #bae6fd;font-size:10px;font-weight:800;padding:1px 6px;border-radius:3px;letter-spacing:.3px}' +
    '.tag-al{display:inline-block;background:#eef2ff;color:#4f46e5;border:1px solid #c7d2fe;font-size:10px;font-weight:800;padding:1px 6px;border-radius:3px;letter-spacing:.3px}' +
    'th.th-sx{background:#e6f7f9;color:#0e7490;border-bottom:1px solid #bae6fd}' +
    'td.td-sx{background:#f4fbfc}' +
    'th.th-al{background:#eef2ff;color:#3730a3;border-bottom:1px solid #c7d2fe}' +
    'td.td-al{background:#fafaff}' +
    'th.th-cb{background:#f0fdfa;color:#0f766e;border-bottom:1px solid #99f6e4}' +
    'td.td-cb{background:#f7fefc}' +
    '@media(max-width:1150px){.scr-filters{grid-template-columns:repeat(2,1fr)}}' +
    '.sf-grp label{display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:4px}' +
    '.sf-grp select,.sf-grp input{width:100%;padding:6px 8px;border:1px solid #cbd5e1;border-radius:4px;font-size:12px;color:#1e293b;background:#fff}' +
    '.dir-radios{display:flex;gap:8px;align-items:center;height:30px;font-size:12px;font-weight:600}' +
    '.dir-radios label{display:inline-flex;align-items:center;gap:4px;margin:0;cursor:pointer}' +
    '.scr-main{padding:14px 24px;max-width:1900px;margin:0 auto}.scr-topbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px}' +
    '.scr-count{font-size:15px;font-weight:600;color:#334155}.scr-row{cursor:pointer}.scr-row:hover td{background:#e6f7f9!important}' +
    '.prog-bar{height:5px;background:#e2e8f0;border-radius:3px;overflow:hidden;margin-bottom:8px;display:none}.prog-fill{height:100%;background:var(--teal);width:0%;transition:width .25s}' +
    '.pg-btns{display:flex;gap:4px;align-items:center;flex-wrap:wrap}' +
    '@media(max-width:768px){' +
      '.top{padding:6px 8px;gap:6px;flex-direction:column;align-items:stretch}' +
      '.top-l{flex-direction:column;align-items:stretch;gap:6px;width:100%}' +
      '.top-brand-row{width:100%;display:flex;align-items:center;justify-content:space-between}' +
      '.logo{font-size:19px;letter-spacing:-.5px}' +
      '.mob-burger{display:inline-flex;align-items:center;justify-content:center;padding:4px 9px;font-size:15px}' +
      '.srch{width:100%;padding:5px 10px;border-radius:6px;background:#f1f5f9;border:1px solid #e2e8f0;order:2}' +
      '.srch input{width:100%;font-size:13.5px}' +
      '.srch .btn{display:none}' +
      '.main-tabs-strip{display:grid!important;grid-template-columns:repeat(3,1fr);gap:4px;width:100%;order:3;background:#f1f5f9;padding:3px;border-radius:7px;border:1px solid #e2e8f0}' +
      '.main-tabs-strip .nav-tab{text-align:center;padding:7px 4px;font-size:12px;font-weight:700;border-bottom:none;border-radius:5px;color:#475569;overflow:hidden;text-overflow:ellipsis}' +
      '.main-tabs-strip .nav-tab.active{background:#009bb0;color:#fff;box-shadow:0 1px 3px rgba(0,0,0,.12)}' +
      '.top-nav-links{display:none;flex-direction:column;align-items:stretch;gap:4px;padding-top:6px;border-top:1px solid #e2e8f0;order:4}' +
      '.top.mob-open .top-nav-links{display:flex}' +
      '.top-nav-links .nav-tab{text-align:left;padding:8px;font-size:13.5px;border-bottom:none;border-radius:5px}' +
      '.pop-wrap{width:100%}' +
      '.pop-wrap > .nav-tab{width:100%;text-align:left}' +
      '.pop-menu{position:static;width:100%;box-shadow:none;border:1px solid #e2e8f0;margin-top:4px;padding:10px}' +
      '#statusBadge{display:none;width:100%;text-align:center;font-size:11px;padding:5px;order:5}' +
      '.top.mob-open #statusBadge{display:block}' +
      '.sub{padding:8px 10px;gap:6px}' +
      '.ttl{width:100%}' +
      '.ttl h1{font-size:17px}' +
      '.meta-pills{width:100%;gap:4px}' +
      '.meta-pill{font-size:10.5px;padding:2px 6px}' +
      '.ctrls{width:100%;gap:6px}' +
      '.cyc-strip{width:100%;justify-content:space-between;padding:5px 8px}' +
      '.cyc-strip select{flex:1;max-width:165px;font-size:12px;padding:4px 6px}' +
      '.cyc-opt{font-size:10.5px;padding:2px 4px}' +
      '.ctrls .btn{padding:8px 10px;font-size:12px;flex:1 1 auto;text-align:center}' +
      '.ctrls .btn-shift-big{min-width:54px;min-height:42px;padding:8px 16px;font-size:18px;font-weight:800;flex:1 1 45%}' +
      '.btn-lock-big.android-visible{padding:9px 16px;min-height:42px;font-size:14px;width:100%}' +
      '.flt-bar{padding:7px 10px}' +
      '.yr-list{max-height:64px;gap:4px 8px}' +
      '.yr-item{min-width:46px;font-size:11px}' +
      '.dr-body{grid-template-columns:1fr}' +
      '.cal-col{border-right:none;border-bottom:1px solid #e2e8f0}' +
      '.pat-cols{grid-template-columns:1fr}' +
      '.grid{grid-template-columns:minmax(0,1fr);padding:6px 6px;gap:8px}' +
      '.card{padding:8px 8px;border-radius:8px;width:100%;overflow:visible}' +
      '.ch{font-size:11px;gap:4px}' +
      '.mchart{height:290px;width:100%}' +
      '.sgrid{grid-template-columns:minmax(0,1fr);gap:8px;width:100%}' +
      '.schart{height:185px;width:100%}' +
      '.twrap{width:100%;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}' +
      '.rec-big{font-size:15.5px}' +
      '.pat4y-list{max-height:380px}' +
      '.dnav{min-height:48px}' +
      '.dnav button{padding:12px 22px;min-width:64px;font-size:19px}' +
      '.dnav span{font-size:14px}' +
      '.scr-banner{padding:12px 12px}' +
      '.scr-banner h2{font-size:16px}' +
      '.scr-sx-wrap{padding:10px 10px}' +
      '.scr-filters{grid-template-columns:1fr 1fr;gap:8px}' +
      '.scr-filters .sf-grp:last-child{grid-column:1 / -1}' +
      '.dir-radios{height:auto;flex-wrap:wrap;justify-content:space-between}' +
      '.dir-radios .btn.teal-solid{padding:7px 14px;font-size:12.5px}' +
      '.scr-alpha-bar{padding:8px 10px;gap:8px;font-size:11px}' +
      '.scr-alpha-bar > span{display:flex;align-items:center;justify-content:space-between;width:48%}' +
      '.scr-alpha-bar select{max-width:125px}' +
      '.scr-main{padding:10px 8px}' +
      '.scr-count{font-size:13px;width:100%}' +
      '.pg-btns{width:100%;justify-content:space-between}' +
      '#scrTBody td:nth-child(2),#screenerView thead th:nth-child(2){position:sticky;left:0;background:#fff;z-index:2;border-right:1px solid #e2e8f0}' +
      '#screenerView thead th:nth-child(2){background:#f8fafc;z-index:3}' +
    '}' +
  '</style>';
  const bodyBlock =
    '<header class="top" id="topHeader">' +
      '<div class="top-l">' +
        '<div class="top-brand-row">' +
          '<div class="logo" onclick="switchView(\'screener\');closeMobileMenu()">Sebastian\'s <span>Seasonality</span></div>' +
          '<button class="mob-burger" onclick="toggleMobileMenu()" aria-label="Menu">☰</button>' +
        '</div>' +
        '<div class="srch"><span class="srch-ico">🔍</span>' +
          '<input id="customSym" list="globalSymList" placeholder="Search" onfocus="if(typeof populateGlobalSearchDatalist===\'function\')populateGlobalSearchDatalist()" oninput="handleSearchDatalistPick(this.value)" onchange="handleSearchDatalistPick(this.value)" onkeydown="if(event.key===\'Enter\'&&this.value.trim()){resolveAndLoadSearch(this.value);closeMobileMenu()}">' +
          '<datalist id="globalSymList"></datalist>' +
          '<button class="btn" style="padding:2px 7px" onclick="resolveAndLoadSearch(document.getElementById(\'customSym\').value);closeMobileMenu()">Go</button>' +
        '</div>' +
        '<div class="main-tabs-strip" id="mainTabsStrip">' +
          '<button class="nav-tab active" id="tabScreener" onclick="switchView(\'screener\');closeMobileMenu()">Screener</button>' +
          '<button class="nav-tab" id="tabChart" onclick="switchView(\'chart\');closeMobileMenu()">Seasonal Chart</button>' +
          '<button class="nav-tab" id="tabPortfolio" onclick="switchView(\'portfolio\');closeMobileMenu()">💼 Portfolio (0/20)</button>' +
        '</div>' +
        '<div class="top-nav-links" id="topNavLinks">' +
          '<div class="pop-wrap" id="popInstWrap">' +
            '<button class="nav-tab" onclick="togglePopularMenu(event)">Popular Instruments ▾</button>' +
            '<div class="pop-menu" id="popInstMenu">' +
              '<div class="pop-grid">' +
                '<div class="pop-col"><h4>Currencies</h4>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'EUR/USD\')">EUR/USD</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'GBP/USD\')">GBP/USD</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'USD/JPY\')">USD/JPY</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'AUD/USD\')">AUD/USD</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'USD/CHF\')">USD/CHF</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'USD/CAD\')">USD/CAD</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'NZD/USD\')">NZD/USD</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'EUR/AUD\')">EUR/AUD</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'GBP/JPY\')">GBP/JPY</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'EUR/GBP\')">EUR/GBP</div>' +
                '</div>' +
                '<div class="pop-col"><h4>Commodities</h4>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'XAU/USD\')">Gold</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'XAG/USD\')">Silver</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'PL=F\')">Platinum</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'HG=F\')">Copper</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'CL=F\')">WTI Crude Oil</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'PA=F\')">Palladium</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'NG=F\')">Natural Gas</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'ZC=F\')">Corn</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'ZS=F\')">Soybeans</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'ZW=F\')">Wheat</div>' +
                '</div>' +
                '<div class="pop-col"><h4>Crypto (Top 10)</h4>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'BTC/USD\')">Bitcoin (BTC)</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'ETH/USD\')">Ethereum (ETH)</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'XRP/USD\')">XRP (XRP)</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'BNB/USD\')">BNB (BNB)</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'SOL/USD\')">Solana (SOL)</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'DOGE/USD\')">Dogecoin (DOGE)</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'ADA/USD\')">Cardano (ADA)</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'TRX/USD\')">TRON (TRX)</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'AVAX/USD\')">Avalanche (AVAX)</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'LINK/USD\')">Chainlink (LINK)</div>' +
                '</div>' +
                '<div class="pop-col"><h4>Indices</h4>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'^GSPC\')">S&amp;P 500</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'^DJI\')">Dow Jones</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'^IXIC\')">NASDAQ 100</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'^GDAXI\')">DAX</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'^STOXX50E\')">EuroStoxx 50</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'^FCHI\')">CAC 40</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'^N225\')">Nikkei 225</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'^VIX\')">CBOE Volatility Index</div>' +
                  '<div class="pop-item" onclick="pickPopularSym(\'DX-Y.NYB\')">U.S. Dollar Index</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div id="statusBadge" class="badge">● Screener Pregătit</div>' +
    '</header>' +
    '<div id="chartView" style="display:none">' +
      '<div class="sub">' +
        '<div class="ttl">' +
          '<h1 id="tN">SPY</h1>' +
          '<span class="ttl-sym" id="tSym">SPY</span>' +
          '<div class="meta-pills" id="tMetaPills"></div>' +
          '<div style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;margin-left:4px">' +
            '<button class="btn" id="btnChartFav" style="padding:3px 9px;font-size:11.5px;color:#b45309;border-color:#fde68a;font-weight:700" onclick="toggleCurrentChartFavorite()" title="Adaugă sau scoate fereastra curentă din Lista Favorite">⭐ +Fav</button>' +
            '<button class="btn teal-solid" style="padding:3px 9px;font-size:11.5px" onclick="quickAddCurrentChartToPortfolio()" title="Adaugă această companie în Portfolio">＋ Buy</button>' +
            '<input type="text" id="chartFavCommentInp" placeholder="Comentariu pattern..." onchange="saveCurrentChartComment(this.value)" onkeydown="if(event.key===\'Enter\')this.blur()" style="padding:3px 8px;border:1px solid #cbd5e1;border-radius:4px;font-size:11.5px;width:185px;background:#f8fafc;color:#1e293b">' +
          '</div>' +
        '</div>' +
        '<div class="ctrls">' +
          '<div class="cyc-strip">' +
            '<span class="cyc-strip-lbl">Examination period:</span>' +
            '<select id="chartExamYears" onchange="selectChartExamPeriod(this.value)">' +
              '<option value="10">10 years</option>' +
              '<option value="15">15 years</option>' +
              '<option value="20">20 years</option>' +
              '<option value="25">25 years</option>' +
              '<option value="30">30 years</option>' +
              '<option value="40">40 years</option>' +
              '<option value="99" selected>Max available (All)</option>' +
            '</select>' +
          '</div>' +
          '<div class="cyc-strip" id="chartCycleBar">' +
            '<span class="cyc-strip-lbl">U.S. presidential elections:</span>' +
            '<span class="cyc-opt active" data-cyc="all" onclick="selectChartElectionCycle(\'all\')">All</span>' +
            '<span class="cyc-opt" data-cyc="elec" onclick="selectChartElectionCycle(\'elec\')">Election years</span>' +
            '<span class="cyc-opt" data-cyc="post" onclick="selectChartElectionCycle(\'post\')">Post-election years</span>' +
            '<span class="cyc-opt" data-cyc="mid" onclick="selectChartElectionCycle(\'mid\')">Midterm years</span>' +
            '<span class="cyc-opt" data-cyc="pre" onclick="selectChartElectionCycle(\'pre\')">Pre-election years</span>' +
          '</div>' +
          '<span id="bL" style="display:none"></span>' +
          '<span id="bS" style="display:none"></span>' +
          '<button class="btn btn-shift-big" onclick="shiftChart(-14)" title="Rotește graficul înapoi cu 14 zile">◀</button>' +
          '<button class="btn btn-shift-big" onclick="shiftChart(14)" title="Rotește graficul înainte cu 14 zile">▶</button>' +
          '<button class="btn" id="bY" onclick="toggleDR()">10 years ▾</button>' +
          '<button class="btn" id="bFlt" onclick="toggleFlt()">Filter ▾</button>' +
          '<button class="btn" onclick="resetOpt()">↺ Reset</button>' +
          '<button class="btn" onclick="expCSV()">⬇ Export CSV</button>' +
          '<div class="dr-pop" id="drPop">' +
            '<div class="dr-head">Date range for the Seasonal Chart</div>' +
            '<div class="dr-body">' +
              '<div class="cal-col">' +
                '<div class="cal-nav"><button onclick="stepCal(\'s\',\'y\',-1)">&lt;</button><select id="calSY" onchange="renderCals()"></select><button onclick="stepCal(\'s\',\'y\',1)">&gt;</button></div>' +
                '<div class="cal-nav"><button onclick="stepCal(\'s\',\'m\',-1)">&lt;</button><select id="calSM" onchange="renderCals()"></select><button onclick="stepCal(\'s\',\'m\',1)">&gt;</button></div>' +
                '<div class="cal-grid" id="calSGrid"></div>' +
              '</div>' +
              '<div class="cal-col">' +
                '<div class="cal-nav"><button onclick="stepCal(\'e\',\'y\',-1)">&lt;</button><select id="calEY" onchange="renderCals()"></select><button onclick="stepCal(\'e\',\'y\',1)">&gt;</button></div>' +
                '<div class="cal-nav"><button onclick="stepCal(\'e\',\'m\',-1)">&lt;</button><select id="calEM" onchange="renderCals()"></select><button onclick="stepCal(\'e\',\'m\',1)">&gt;</button></div>' +
                '<div class="cal-grid" id="calEGrid"></div>' +
              '</div>' +
              '<div class="dr-side">' +
                '<div class="dr-presets">' +
                  '<div onclick="setPresetYrs(5)">5 years</div><div onclick="setPresetYrs(10)">10 years</div>' +
                  '<div onclick="setPresetYrs(15)">15 years</div><div onclick="setPresetYrs(25)">25 years</div><div onclick="setPresetYrs(999)">All history</div>' +
                '</div>' +
                '<div class="dr-btns"><button class="btn-apply" onclick="applyDR()">Apply</button><button class="btn-cancel" onclick="closeDR()">Cancel</button></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="flt-bar" id="fltBar">' +
        '<div class="flt-row1">' +
          '<div class="flt-grp"><b>Market trend:</b><span class="flt-lnk" onclick="filterCycle(\'bull\')">Bullish</span><span class="flt-lnk" onclick="filterCycle(\'bear\')">Bearish</span></div>' +
          '<div class="flt-grp"><b>2-year cycle:</b><span class="flt-lnk" onclick="filterCycle(\'even\')">Even years</span><span class="flt-lnk" onclick="filterCycle(\'odd\')">Odd years</span></div>' +
          '<div class="flt-grp"><b>U.S. presidential elections:</b><span class="flt-lnk" data-cyc="all" onclick="selectChartElectionCycle(\'all\')">All</span><span class="flt-lnk" data-cyc="elec" onclick="selectChartElectionCycle(\'elec\')">Election years</span><span class="flt-lnk" data-cyc="post" onclick="selectChartElectionCycle(\'post\')">Post-election years</span><span class="flt-lnk" data-cyc="mid" onclick="selectChartElectionCycle(\'mid\')">Midterm years</span><span class="flt-lnk" data-cyc="pre" onclick="selectChartElectionCycle(\'pre\')">Pre-election years</span></div>' +
        '</div>' +
        '<div><b style="color:#334155">Select years to display (<span id="availCntLbl">0</span> ani disponibili):</b><span class="flt-lnk yr-act-lnk on" onclick="setAllYrs(true)">All</span><span class="flt-lnk yr-act-lnk" onclick="setAllYrs(false)">None</span><div class="yr-list" id="yrCheckboxes"></div></div>' +
      '</div>' +
      '<div class="grid">' +
        '<div class="lcol">' +
          '<div class="card">' +
            '<div class="ch">' +
              '<span id="cSub">Seasonal trend (Real Daily Closes)</span>' +
              '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
                '<span><i class="dot" style="background:#009bb0"></i><b style="color:#009bb0">Seasonax (Arith.)</b></span>' +
                '<label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;color:#4f46e5;font-weight:700"><input type="checkbox" id="chkShow4yCurve" onchange="calc()" style="accent-color:#4f46e5;cursor:pointer"> <i class="dot" style="background:#4f46e5;margin-right:0"></i>4Y Alpha (Quant)</label>' +
                '<span id="wLbl" style="color:var(--teal);font-weight:700">01 Jan – 31 Dec</span>' +
                '<button type="button" id="btnChartLock" class="btn-lock-big locked" onclick="toggleChartAndYearsLock()" title="Blocat implicit pe Android. Apasă pentru a debloca.">🔒 Locked (Grafic + Ani)</button>' +
              '</div>' +
            '</div>' +
            '<div class="mchart" id="mC"><div class="tip" id="tip"></div></div>' +
          '</div>' +
          '<div class="sgrid">' +
            '<div class="card"><div class="ch" style="justify-content:center;font-weight:600;color:#475569">Cumulative profit</div><div class="schart" id="cumC"></div></div>' +
            '<div class="card"><div class="ch" style="justify-content:center;font-weight:600;color:#475569">Individual returns</div><div class="schart" id="barC"></div></div>' +
          '</div>' +
          '<div class="card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:6px;flex-wrap:wrap">' +
              '<span style="font-size:11px;color:#64748b">Glisează stânga-dreapta pe tabel ⇄</span>' +
              '<button class="btn" style="padding:2px 7px;font-size:10.5px" onclick="resetChartColumns()" title="Resetează ordinea coloanelor din acest tabel">↺ Reset Cols</button>' +
            '</div>' +
            '<div class="twrap">' +
              '<table id="chartTable">' +
                '<thead id="chartTHead"></thead>' +
                '<tbody id="tB"></tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<aside class="rcol">' +
          '<div class="card">' +
            '<div class="dnav"><button onclick="shiftD(-1)" title="Mută fereastra -1 zi">◀</button><span id="sW" onclick="togglePatPop()" title="Click pentru a alege data de start și final">01 Jan – 31 Dec ▾</span><button onclick="shiftD(1)" title="Mută fereastra +1 zi">▶</button></div>' +
            '<div class="pat-pop" id="patPop">' +
              '<div class="pat-cols">' +
                '<div class="pat-box">' +
                  '<div class="cal-nav"><button onclick="stepPatM(\'s\',-1)">&lt;</button><select id="patSM" onchange="renderPatCals()"></select><button onclick="stepPatM(\'s\',1)">&gt;</button></div>' +
                  '<div class="pat-dow"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>' +
                  '<div class="cal-grid" id="patSGrid"></div>' +
                '</div>' +
                '<div class="pat-box">' +
                  '<div class="cal-nav"><button onclick="stepPatM(\'e\',-1)">&lt;</button><select id="patEM" onchange="renderPatCals()"></select><button onclick="stepPatM(\'e\',1)">&gt;</button></div>' +
                  '<div class="pat-dow"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>' +
                  '<div class="cal-grid" id="patEGrid"></div>' +
                '</div>' +
              '</div>' +
              '<div class="pat-foot">' +
                '<button class="btn-apply" style="padding:6px 24px" onclick="applyPatDates()">Apply</button>' +
                '<button class="btn-cancel" style="padding:5px 14px" onclick="closePatPop()">Cancel</button>' +
              '</div>' +
            '</div>' +
            '<div class="rec-card">' +
              '<div class="rec-hdr">' +
                '<span style="font-weight:800;font-size:11px;color:#0f172a">AVERAGE RETURN &amp; TARGET</span>' +
                '<div style="display:flex;gap:4px;align-items:center">' +
                  '<button class="btn teal-solid" style="padding:2px 7px;font-size:10.5px" onclick="quickAddCurrentChartToPortfolio()" title="Adaugă această companie în Portfolio (+ Buy)">+ Buy</button>' +
                  '<span class="rec-pill" id="recDirBadge">▲ BUY (LONG)</span>' +
                '</div>' +
              '</div>' +
              '<div class="rec-grid">' +
                '<div class="rec-box" style="border-color:#bae6fd">' +
                  '<div style="font-size:10px;font-weight:800;color:#009bb0">AVG RETURN (SX)</div>' +
                  '<div class="rec-big" id="recSxPct" style="color:#009bb0">+0.00%</div>' +
                  '<div class="rec-prob" id="recSxProb">Win: 0% • Hit: 0%</div>' +
                '</div>' +
                '<div class="rec-box" style="border-color:#c7d2fe;background:#fafaff">' +
                  '<div style="font-size:10px;font-weight:800;color:#4f46e5">4Y ALPHA TARGET</div>' +
                  '<div class="rec-big" id="rec4yPct" style="color:#4f46e5">+0.00%</div>' +
                  '<div class="rec-prob" id="rec4yProb">Odds: 0% • Hit: 0%</div>' +
                '</div>' +
              '</div>' +
              '<div class="rec-box-avg">' +
                '<div style="font-size:10px;font-weight:800;color:#0f766e">COMBINED AVG RETURN</div>' +
                '<div class="rec-big" id="recAvgPct" style="color:#0f766e">+0.00%</div>' +
                '<div class="rec-prob" id="recAvgProb">Avg Prob: 0% • 0 Trades</div>' +
              '</div>' +
            '</div>' +
            '<div class="pat4y-wrap">' +
              '<div class="pat4y-hdr">' +
                '<span style="font-weight:800;font-size:11px;color:#0f172a">📅 PATTERNS DE AZI (BUY • ≤ 3 LUNI)</span>' +
                '<select id="pat4yDirFilter" onchange="renderNext4YPatterns()" style="padding:2px 5px;border:1px solid #cbd5e1;border-radius:4px;font-size:10.5px;font-weight:700;color:#334155">' +
                  '<option value="long" selected>Doar Buy (Long) ▲</option>' +
                '</select>' +
              '</div>' +
              '<div class="pat4y-tabs" id="pat4yYearTabs">' +
                '<button class="p4y-tab act" data-yr="all" onclick="setPat4YYearTab(\'all\')">Toți (4Y)</button>' +
                '<button class="p4y-tab" data-yr="2026" onclick="setPat4YYearTab(2026)">2026</button>' +
                '<button class="p4y-tab" data-yr="2027" onclick="setPat4YYearTab(2027)">2027</button>' +
                '<button class="p4y-tab" data-yr="2028" onclick="setPat4YYearTab(2028)">2028</button>' +
                '<button class="p4y-tab" data-yr="2029" onclick="setPat4YYearTab(2029)">2029</button>' +
              '</div>' +
              '<div class="pat4y-list" id="pat4yList"></div>' +
            '</div>' +
          '</div>' +
        '</aside>' +
      '</div>' +
    '</div>' +
    '<div id="screenerView" class="scr-view"></div>' +
    '<div id="portfolioView" class="scr-view" style="display:none"></div>';

  document.getElementById("root").innerHTML = styleBlock + bodyBlock;
})();

function toggleMobileMenu(){
  const h = document.getElementById("topHeader");
  if(h) h.classList.toggle("mob-open");
}

function closeMobileMenu(){
  const h = document.getElementById("topHeader");
  if(h) h.classList.remove("mob-open");
}

function togglePopularMenu(e){
  if(e) e.stopPropagation();
  const m = document.getElementById("popInstMenu");
  if(m) m.classList.toggle("open");
}

document.addEventListener("click", function(e){
  const w = document.getElementById("popInstWrap");
  const m = document.getElementById("popInstMenu");
  if(w && m && !w.contains(e.target)) m.classList.remove("open");
});

function openChartInNewTab(sym, sDoy, eDoy, dir, yrsCount, cycle){
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("view", "chart");
  url.searchParams.set("sym", sym);
  if(sDoy !== undefined && sDoy !== null) url.searchParams.set("s", String(sDoy));
  if(eDoy !== undefined && eDoy !== null) url.searchParams.set("e", String(eDoy));
  url.searchParams.set("dir", dir || "long");
  if(yrsCount !== undefined && yrsCount !== null) url.searchParams.set("yrs", String(yrsCount));
  if(cycle) url.searchParams.set("cyc", String(cycle));
  window.open(url.toString(), "_blank");
}

function resolveSearchTargetSymbol(rawInput){
  const q = (rawInput || "").trim();
  if(!q) return "";
  const up = q.toUpperCase();
  const allItems = [
    ...(typeof getSp500CleanList === "function" ? getSp500CleanList() : (typeof SP500_ALL !== "undefined" ? SP500_ALL : [])),
    ...(typeof getEu600List === "function" ? getEu600List() : (typeof STOXX_EU600_ALL !== "undefined" ? STOXX_EU600_ALL : [])),
    ...(typeof getIntlList === "function" ? getIntlList() : (typeof FTSE_INTL_LEADERS !== "undefined" ? FTSE_INTL_LEADERS : []))
  ];
  const exact = allItems.find(x => x && x.s && x.s.toUpperCase() === up);
  if(exact) return exact.s;
  const byName = allItems.find(x => x && x.n && x.n.toLowerCase().includes(q.toLowerCase()));
  if(byName) return byName.s;
  return up;
}

window.resolveAndLoadSearch = function(rawInput){
  const targetSym = resolveSearchTargetSymbol(rawInput);
  if(!targetSym) return;
  const inp = document.getElementById("customSym");
  if(inp) inp.value = "";
  const { yrs, cyc } = getScreenerSyncParams();
  openChartInNewTab(targetSym, undefined, undefined, "long", yrs, cyc);
};

function handleSearchDatalistPick(val){
  const q = (val || "").trim();
  if(!q) return;
  const dl = document.getElementById("globalSymList");
  if(!dl || !dl.options) return;
  for(let i = 0; i < dl.options.length; i++){
    if(dl.options[i].value === q){
      closeMobileMenu();
      window.resolveAndLoadSearch(q);
      return;
    }
  }
}

function getScreenerSyncParams(){
  let saved = {};
  try{ saved = JSON.parse(localStorage.getItem("seasonax_scr_sticky_filters_v1") || "{}") || {}; }catch(e){}
  const yrs = parseInt(document.getElementById("scrYears")?.value || saved.years || (typeof st !== "undefined" && st.chartExamYears) || "40", 10);
  const cyc = document.getElementById("scrCycle")?.value || saved.cycle || (typeof st !== "undefined" && st.activeChartCycle) || "all";
  return { yrs, cyc };
}

function pickPopularSym(sym){
  const menu = document.getElementById("popInstMenu");
  if(menu) menu.classList.remove("open");
  closeMobileMenu();
  const { yrs, cyc } = getScreenerSyncParams();
  openChartInNewTab(sym, undefined, undefined, "long", yrs, cyc);
}

function syncBrowserHistoryForView(viewName){
  if(window._isPopStateNav) return;
  try{
    const url = new URL(window.location.href);
    url.searchParams.set("view", viewName);
    if(viewName === "chart" && typeof st !== "undefined" && st.sym){
      url.searchParams.set("sym", st.sym);
      if(!st.noSelection && st.sDoy !== undefined && st.eDoy !== undefined){
        url.searchParams.set("s", String(st.sDoy));
        url.searchParams.set("e", String(st.eDoy));
      } else {
        url.searchParams.delete("s");
        url.searchParams.delete("e");
      }
      if(st.activeChartCycle) url.searchParams.set("cyc", st.activeChartCycle);
    } else {
      url.searchParams.delete("sym");
      url.searchParams.delete("s");
      url.searchParams.delete("e");
      url.searchParams.delete("cyc");
    }
    const stateObj = {
      view: viewName,
      sym: (typeof st !== "undefined" && st.sym) ? st.sym : null,
      sDoy: (typeof st !== "undefined") ? st.sDoy : undefined,
      eDoy: (typeof st !== "undefined") ? st.eDoy : undefined,
      noSelection: (typeof st !== "undefined") ? !!st.noSelection : true,
      cycle: (typeof st !== "undefined") ? (st.activeChartCycle || "all") : "all"
    };
    const curState = window.history.state;
    if(!curState || curState.view !== stateObj.view || curState.sym !== stateObj.sym || curState.sDoy !== stateObj.sDoy || curState.eDoy !== stateObj.eDoy){
      window.history.pushState(stateObj, "", url.toString());
    }
  }catch(e){}
}

(function bindHistoryNavigation(){
  let installed = false;
  function wrapSwitchView(){
    if(installed || typeof window.switchView !== "function") return;
    installed = true;
    const origSwitchView = window.switchView;
    window.switchView = function(viewName){
      const res = origSwitchView.apply(this, arguments);
      syncBrowserHistoryForView(viewName);
      return res;
    };
  }
  wrapSwitchView();
  window.addEventListener("DOMContentLoaded", wrapSwitchView);
  window.addEventListener("load", wrapSwitchView);

  window.addEventListener("popstate", function(ev){
    const state = ev.state;
    const params = new URLSearchParams(window.location.search);
    const targetView = (state && state.view) || params.get("view") || "screener";
    const targetSym = (state && state.sym) || params.get("sym");
    window._isPopStateNav = true;
    try{
      if(typeof window.switchView === "function") window.switchView(targetView);
      if(targetView === "chart" && targetSym && typeof loadLive === "function"){
        const s = (state && state.sDoy !== undefined && !state.noSelection) ? state.sDoy : (params.get("s") ? parseInt(params.get("s"), 10) : undefined);
        const e = (state && state.eDoy !== undefined && !state.noSelection) ? state.eDoy : (params.get("e") ? parseInt(params.get("e"), 10) : undefined);
        const cyc = (state && state.cycle) || params.get("cyc") || undefined;
        if(typeof st !== "undefined" && st.sym === targetSym){
          if(s !== undefined && e !== undefined){
            st.sDoy = s;
            st.eDoy = e;
            st.noSelection = false;
          }
          if(typeof calc === "function") calc();
        } else {
          loadLive(targetSym, s, e, "long", undefined, cyc);
        }
      }
    } finally {
      window._isPopStateNav = false;
    }
  });
})();

function applyChartSelectionFromControls(){
  if(typeof st === "undefined" || !st.availYrs || !st.availYrs.length) return;
  st.scrYrOffset = 0;
  const examYrs = st.chartExamYears || parseInt(document.getElementById("chartExamYears")?.value || "99", 10);
  const cyc = st.activeChartCycle || "all";
  const maxYr = st.availYrs[st.availYrs.length - 1] || 2026;
  const baseYrs = examYrs >= 90 ? [...st.availYrs] : st.availYrs.filter(y => y >= maxYr - examYrs + 1);
  const filtered = (cyc === "all") ? baseYrs : baseYrs.filter(y => typeof matchesElectionCycle === "function" && matchesElectionCycle(y, cyc));

  st.activeYearsSpan = baseYrs.length;
  st.selectedYrs = new Set(filtered);
  st.drStart = { y: filtered[0] || baseYrs[0], m: 0, d: 1 };
  st.drEnd   = { y: filtered[filtered.length - 1] || baseYrs[baseYrs.length - 1], m: 11, d: 31 };

  const bY = document.getElementById("bY");
  if(bY) bY.textContent = st.selectedYrs.size + " years" + (cyc && cyc !== "all" ? " (" + cyc + ")" : "") + " ▾";

  if(typeof syncCalDropdowns === "function") syncCalDropdowns();
  if(typeof renderCals === "function") renderCals();
  if(typeof renderYearCheckboxes === "function") renderYearCheckboxes();
  if(typeof syncActiveElectionCycleUI === "function") syncActiveElectionCycleUI([...st.selectedYrs]);
  if(typeof calc === "function") calc();
}

function selectChartExamPeriod(val){
  const yrs = parseInt(val, 10) || 99;
  st.chartExamYears = yrs;
  const sel = document.getElementById("chartExamYears");
  if(sel && String(sel.value) !== String(yrs)) sel.value = String(yrs);
  applyChartSelectionFromControls();
}

function selectChartElectionCycle(cyc){
  st.activeChartCycle = cyc;
  applyChartSelectionFromControls();
}

function isAndroidDevice(){
  try{
    const ua = navigator.userAgent || "";
    if(/Android/i.test(ua)) return true;
    const isWinOrMac = /Windows|Macintosh|iPhone|iPad|iPod/i.test(ua);
    const hasTouch = (navigator.maxTouchPoints || 0) > 1 || ("ontouchstart" in window);
    return !isWinOrMac && hasTouch;
  }catch(e){ return false; }
}

let _androidDefaultLockInitialized = false;

function isChartAndYearsLocked(){
  if(!isAndroidDevice()) return false;
  if(!_androidDefaultLockInitialized){
    _androidDefaultLockInitialized = true;
    if(typeof st !== "undefined") st.chartLocked = true;
    return true;
  }
  if(typeof st !== "undefined" && st.chartLocked !== undefined) return !!st.chartLocked;
  return true;
}

function applyChartAndYearsLockState(){
  const onAndroid = isAndroidDevice();
  const locked = onAndroid && isChartAndYearsLocked();
  if(typeof st !== "undefined") st.chartLocked = locked;

  const btn = document.getElementById("btnChartLock");
  if(btn){
    if(!onAndroid){
      btn.style.display = "none";
      btn.classList.remove("android-visible");
    } else {
      btn.style.display = "";
      btn.className = "btn-lock-big android-visible " + (locked ? "locked" : "unlocked");
      btn.innerHTML = locked ? "🔒 Locked (Grafic + Ani)" : "🔓 Unlocked (Grafic + Ani)";
      btn.title = locked ? "Blocat: atingerea graficului și a anilor este dezactivată la scroll. Apasă pentru a debloca." : "Deblocat: poți selecta pe grafic și bifa ani. Apasă pentru a bloca la scroll.";
    }
  }

  const mC = document.getElementById("mC");
  if(mC) mC.classList.toggle("chart-locked", locked);

  const fltBar = document.getElementById("fltBar");
  if(fltBar) fltBar.classList.toggle("yrs-locked", locked);

  document.querySelectorAll("#yrCheckboxes input[type='checkbox']").forEach(chk => { chk.disabled = locked; });
}

function toggleChartAndYearsLock(){
  if(!isAndroidDevice()) return;
  const next = !isChartAndYearsLocked();
  if(typeof st !== "undefined") st.chartLocked = next;
  applyChartAndYearsLockState();
}

setTimeout(applyChartAndYearsLockState, 50);
