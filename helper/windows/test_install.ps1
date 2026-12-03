# CI: install the built Windows app silently, check it, and uninstall it.
# Touches no rig — it only runs the offline self-test from the installed bundle
# and checks the registry/shortcut the installer writes.
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$Exe = Join-Path $PSScriptRoot "build\ASIAIR-Plan-Sender-Setup.exe"
$App = Join-Path $env:LOCALAPPDATA "Programs\ASIAIR Plan Sender"
$Py  = Join-Path $App "python\python.exe"

Write-Host "== install silently"
Start-Process $Exe -ArgumentList "/VERYSILENT", "/SUPPRESSMSGBOXES", "/NORESTART" -Wait
if (-not (Test-Path (Join-Path $App "python\pythonw.exe"))) { throw "not installed" }

Write-Host "== the installed bundle passes its self-test"
& $Py -s -B -m sendwin._selftest
if ($LASTEXITCODE -ne 0) { throw "self-test failed in the installed bundle" }

Write-Host "== the asiairplan:// link is registered to this app"
$cmd = (Get-ItemProperty "HKCU:\Software\Classes\asiairplan\shell\open\command" -ErrorAction Stop)."(default)"
if ($cmd -notmatch "sendwin") { throw "asiairplan command doesn't point at the app: $cmd" }
if (-not (Get-ItemProperty "HKCU:\Software\Classes\.asiairplan" -ErrorAction SilentlyContinue)) { throw ".asiairplan type not registered" }
$lnk = Join-Path ([Environment]::GetFolderPath("Programs")) "ASIAIR Plan Sender.lnk"
if (-not (Test-Path $lnk)) { throw "no Start-menu shortcut" }

Write-Host "== serve the page headlessly and read it back"
& $Py -s -B -c "import json,urllib.request;from sendwin import core,server,_selftest;u,h,s=server.serve(core.parse_plan_file(json.dumps(_selftest.SAMPLE).encode()));print('heading' if 'Send direct to ASIAIR' in urllib.request.urlopen(u).read().decode() else 'NO HEADING');h.shutdown()"
if ($LASTEXITCODE -ne 0) { throw "server check failed" }

Write-Host "== uninstall"
Start-Process (Join-Path $App "unins000.exe") -ArgumentList "/VERYSILENT", "/SUPPRESSMSGBOXES", "/NORESTART" -Wait
Start-Sleep 2
if (Test-Path (Join-Path $App "python")) { throw "app folder still there" }
if (Get-ItemProperty "HKCU:\Software\Classes\asiairplan\shell\open\command" -ErrorAction SilentlyContinue) { throw "asiairplan key left behind" }
Write-Host "all good"
exit 0
