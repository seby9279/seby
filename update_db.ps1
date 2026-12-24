Set-Location $PSScriptRoot

$mDays = @(31,28,31,30,31,30,31,31,30,31,30,31)
function Get-Doy($mo, $dy) {
    $s = 0; for($i=0; $i -lt ($mo-1); $i++){ $s += $mDays[$i] }
    return [Math]::Min(364, $s + $dy - 1)
}

$jsText = (Get-Content "sp500_a.js" -Raw) + "`n" + (Get-Content "sp500_b.js" -Raw)
$syms = [regex]::Matches($jsText, 's:\s*"([^"]+)"') | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique
Write-Host "Gasite $($syms.Count) simboluri. Descarcare de pe Stooq..." -ForegroundColor Cyan

$db = @{}
$nowMs = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$wc = New-Object System.Net.WebClient
$wc.Headers.Add("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")

$hStooq = "https://" + "stooq." + "com/q/d/l/?s="
$idx = 0

foreach ($sym in $syms) {
    $idx++
    $stooqSym = if ($sym.Contains("/")) { $sym.Replace("/","").ToLower() } else { ($sym.Replace(".","-").ToLower() + ".us") }
    $url = $hStooq + $stooqSym + "&i=d"
    try {
        $csv = $wc.DownloadString($url)
        if ($csv -match "Date,Open") {
            $lines = $csv.Trim().Split("`n")
            if ($lines.Count -ge 150) {
                $byYr = @{}
                for ($i = 1; $i -lt $lines.Count; $i++) {
                    $cols = $lines[$i].Split(",")
                    if ($cols.Count -lt 5) { continue }
                    $dtParts = $cols[0].Trim().Split("-")
                    if ($dtParts.Count -lt 3) { continue }
                    $yrInt = [int]$dtParts[0]
                    if ($yrInt -lt 2002) { continue }
                    $yr = [string]$yrInt
                    $doy = Get-Doy ([int]$dtParts[1]) ([int]$dtParts[2])
                    $c = [Math]::Round([double]$cols[4], 2)
                    if (-not $byYr.ContainsKey($yr)) { $byYr[$yr] = New-Object System.Collections.Generic.List[string] }
                    $byYr[$yr].Add("$doy`:$c")
                }
                if ($byYr.Count -ge 2) {
                    $slimY = @{}
                    foreach ($k in $byYr.Keys) { $slimY[$k] = ($byYr[$k] -join "|") }
                    $db[$sym] = @{ y = $slimY; m = @{ exchange = "NYSE/NASDAQ"; currency = "USD" }; ts = $nowMs }
                    Write-Host "[$idx/$($syms.Count)] OK: $sym ($($byYr.Count) ani)" -ForegroundColor Green
                }
            }
        }
    } catch {
        Write-Host "[$idx/$($syms.Count)] Sarit: $sym" -ForegroundColor Yellow
    }
    Start-Sleep -Milliseconds 150
}

$outJson = $db | ConvertTo-Json -Depth 6 -Compress
[System.IO.File]::WriteAllText("$PSScriptRoot\sp500_db.js", "var SP500_PRELOADED_DB = $outJson;")
Write-Host "GATA! Salvate $($db.Count) companii in sp500_db.js" -ForegroundColor Cyan
