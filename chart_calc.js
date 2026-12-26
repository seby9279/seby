name: Update Seasonax Daily Database

on:
  schedule:
    - cron: '30 22 * * 1-5'
  workflow_dispatch:

permissions:
  contents: write

jobs:
  update-db:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: '3.11'

      - name: Install yfinance
        run: pip install yfinance pandas

      - name: Fetch Yahoo Finance 50Y daily data & rebuild databases
        run: |
          python - << 'EOF'
          import re, json, time, os
          import yfinance as yf
          import pandas as pd

          m_days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
          def date_to_doy(mo, dy):
              return min(364, sum(m_days[:mo-1]) + dy - 1)

          POPULAR_EXTRAS = [
              "SPY", "QQQ", "DIA",
              "EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD", "USD/CHF",
              "USD/CAD", "NZD/USD", "EUR/AUD", "GBP/JPY", "EUR/GBP",
              "XAU/USD", "XAG/USD", "PL=F", "HG=F", "CL=F",
              "PA=F", "NG=F", "ZC=F", "ZS=F", "ZW=F",
              "BTC/USD", "ETH/USD", "XRP/USD", "BNB/USD", "SOL/USD",
              "DOGE/USD", "ADA/USD", "TRX/USD", "AVAX/USD", "LINK/USD",
              "^GSPC", "^DJI", "^IXIC", "^GDAXI", "^STOXX50E",
              "^FCHI", "^N225", "^VIX", "DX-Y.NYB"
          ]

          ALIAS_MAP = {
              "EUR/USD": "EURUSD=X", "GBP/USD": "GBPUSD=X", "USD/JPY": "USDJPY=X",
              "AUD/USD": "AUDUSD=X", "USD/CHF": "USDCHF=X", "USD/CAD": "USDCAD=X",
              "NZD/USD": "NZDUSD=X", "EUR/AUD": "EURAUD=X", "GBP/JPY": "GBPJPY=X",
              "EUR/GBP": "EURGBP=X", "XAU/USD": "GC=F", "XAG/USD": "SI=F",
              "BTC/USD": "BTC-USD", "ETH/USD": "ETH-USD", "XRP/USD": "XRP-USD",
              "BNB/USD": "BNB-USD", "SOL/USD": "SOL-USD", "DOGE/USD": "DOGE-USD",
              "ADA/USD": "ADA-USD", "TRX/USD": "TRX-USD", "AVAX/USD": "AVAX-USD",
              "LINK/USD": "LINK-USD"
          }

          def to_yahoo(s):
              if s in ALIAS_MAP:
                  return ALIAS_MAP[s]
              if s.endswith("/USD"):
                  return s.replace("/USD", "-USD")
              if "/" in s:
                  return s.replace("/", "") + "=X"
              intl_sufs = (".DE",".PA",".SW",".L",".AS",".MI",".MC",".ST",".CO",".OL",".HE",".BR",".VI",".LS",".IR",".WA",".PR",".BD",".AT",".TO",".AX",".HK",".T",".KS",".TW",".NS",".SA",".MX",".JK",".SI",".BK",".JO",".NYB")
              if "." in s and not s.endswith(intl_sufs):
                  return s.replace(".", "-")
              return s

          def extract_symbols(files):
              syms = []
              for fn in files:
                  if os.path.exists(fn):
                      with open(fn, "r", encoding="utf-8") as f:
                          txt = f.read()
                      syms += re.findall(r'\bs\s*:\s*"([^"]+)"', txt)
              seen = set()
              out = []
              for s in syms:
                  if s not in seen:
                      seen.add(s)
                      out.append(s)
              return out

          def load_existing_db(fn, var_name):
              if not os.path.exists(fn):
                  return {}
              with open(fn, "r", encoding="utf-8") as f:
                  txt = f.read().strip()
              prefix = f"var {var_name} = "
              if txt.startswith(prefix):
                  txt = txt[len(prefix):]
              if txt.endswith(";"):
                  txt = txt[:-1]
              try:
                  return json.loads(txt)
              except Exception:
                  return {}

          def update_group(syms, db_file, var_name, is_sp500=False):
              db = load_existing_db(db_file, var_name)
              now_ms = int(time.time() * 1000)

              batch_size = 50
              for i in range(0, len(syms), batch_size):
                  batch = syms[i:i+batch_size]
                  y_map = {to_yahoo(s): s for s in batch}

                  try:
                      df = yf.download(list(y_map.keys()), period="max", interval="1d", group_by="ticker", auto_adjust=True, threads=True, progress=False)
                  except Exception as e:
                      print("Batch error:", e)
                      continue

                  for y_s, orig_s in y_map.items():
                      try:
                          sub = df[y_s] if len(y_map) > 1 else df
                          if sub is None or sub.empty or "Close" not in sub:
                              continue
                          closes = sub["Close"].dropna()
                          if len(closes) < 50:
                              continue

                          by_yr = {}
                          for dt, val in closes.items():
                              yr = dt.year
                              if yr < 1975:
                                  continue
                              doy = date_to_doy(dt.month, dt.day)
                              v = float(val)
                              c_str = f"{v:.4f}" if v < 10 else f"{v:.2f}"
                              by_yr.setdefault(str(yr), []).append(f"{doy}:{c_str}")

                          if len(by_yr) >= 2:
                              slim_y = {yr: "|".join(pts) for yr, pts in by_yr.items()}
                              old_entry = db.get(orig_s, {})
                              mc_val = old_entry.get("mc", 0)
                              if not mc_val or mc_val <= 0:
                                  try:
                                      fi = yf.Ticker(y_s).fast_info
                                      raw_mc = getattr(fi, "market_cap", None) or (fi.get("marketCap") if isinstance(fi, dict) else 0)
                                      if raw_mc and raw_mc > 0:
                                          mc_val = round(float(raw_mc) / 1e9, 1)
                                  except Exception:
                                      mc_val = 0

                              db[orig_s] = {
                                  "y": slim_y,
                                  "m": old_entry.get("m", {"exchange": "NYSE/NASDAQ" if is_sp500 else "Global", "currency": "USD"}),
                                  "mc": mc_val,
                                  "ts": now_ms
                              }
                      except Exception:
                          pass
                  time.sleep(1)

              with open(db_file, "w", encoding="utf-8") as f:
                  f.write(f"var {var_name} = " + json.dumps(db, separators=(",", ":")) + ";\n")
              print(f"Saved {len(db)} symbols into {db_file}")

          sp_syms = extract_symbols(["sp500_a.js", "sp500_b.js"])
          for extra in POPULAR_EXTRAS:
              if extra not in sp_syms:
                  sp_syms.append(extra)
          update_group(sp_syms, "sp500_db.js", "SP500_PRELOADED_DB", is_sp500=True)

          eu_syms = extract_symbols(["eu600.js"])
          if eu_syms:
              update_group(eu_syms, "eu600_db.js", "EU600_PRELOADED_DB", is_sp500=False)

          intl_syms = extract_symbols(["ftse_intl.js"])
          if intl_syms:
              update_group(intl_syms, "intl_db.js", "INTL_PRELOADED_DB", is_sp500=False)
          EOF

      - name: Commit and push updated databases
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@github.com"
          git add sp500_db.js eu600_db.js intl_db.js
          git diff --staged --quiet || git commit -m "Auto-update daily market databases (with Popular Instruments)"
          git push
