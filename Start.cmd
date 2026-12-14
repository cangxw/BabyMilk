@echo off
cd /d "%~dp0"
set "PORT=8766"
powershell.exe -NoProfile -Command "$node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source; if (!$node) { $node = Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' | Sort-Object Version -Descending | ForEach-Object { Join-Path $_.InstallLocation 'dependencies\node\bin\node.exe' } | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1 }; if ($node) { & $node server.js } else { Write-Error 'Install Node.js 20+ and try again.' }"
pause
