$ErrorActionPreference = "Stop"

Write-Host "Actualizare baza de date SP500 & Macro (prețuri ajustate la dividende)..." -ForegroundColor Cyan

python -c @"
import re, json, time
import yfinance as yf
import pandas as pd

m_days = [31,28,31,30,31,30,31,31,30,31,30,31]
def get_doy(mo, dy):
    return min(364, sum(m_days[:mo-1]) + dy - 1)

txt = open('sp500_a.js', encoding='utf-8').read() + '\n' + open('sp500_b.js', encoding='utf-8').read()
syms = list(dict.fromkeys(re.findall(r's:\s*"([^"]+)"', txt)))

extra_map = {
    'SPY': 'SPY',
    'QQQ': 'QQQ',
    'DIA': 'DIA',
    'XAU/USD': 'GC=F',
    'EUR/USD': 'EURUSD=X',
    'BTC/USD': 'BTC-USD'
}

y_map = {s: s.replace('.', '-').replace('/', '-') for s in syms}
y_map.update(extra_map)
rev_map = {v: k for k, v in y_map.items()}

df = yf.download(list(y_map.values()), start='1970-01-01', interval='1d', auto_adjust=True, threads=True, progress=True)
close_df = df['Close'] if 'Close' in df.columns else df.xs('Close', axis=1, level=1)

db = {}
now_ms = int(time.time() * 1000)

for y_sym, orig_sym in rev_map.items():
    try:
        if y_sym not in close_df.columns:
            continue
        sub = close_df[y_sym].dropna()
        if len(sub) < 150:
            continue
        by_yr = {}
        for dt, val in sub.items():
            yr = str(dt.year)
            doy = get_doy(dt.month, dt.day)
            by_yr.setdefault(yr, []).append(f'{doy}:{round(float(val), 4)}')
        if len(by_yr) >= 2:
            slim_y = {k: '|'.join(v) for k, v in by_yr.items()}
            exch = 'FOREX/CRYPTO' if '/' in orig_sym else ('ETF' if orig_sym in ['SPY','QQQ','DIA'] else 'NYSE/NASDAQ')
            db[orig_sym] = {'y': slim_y, 'm': {'exchange': exch, 'currency': 'USD'}, 'ts': now_ms}
    except Exception:
        pass

print(f'SUCCESS: Saved {len(db)} instruments.')
if len(db) == 0:
    raise RuntimeError('0 instruments downloaded!')

with open('sp500_db.js', 'w', encoding='utf-8') as f:
    f.write('var SP500_PRELOADED_DB = ' + json.dumps(db, separators=(',', ':')) + ';')
"@

Write-Host "Gata! sp500_db.js a fost regenerat cu date ajustate." -ForegroundColor Green
