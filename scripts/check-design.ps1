param([string]$Record)
$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot
$candidates = @(
  (Join-Path $env:LOCALAPPDATA 'Programs\Python\Python314\python.exe'),
  (Join-Path $env:USERPROFILE 'anaconda3\python.exe')
)
$pythonCommand = Get-Command python -ErrorAction SilentlyContinue
if ($pythonCommand) { $candidates += $pythonCommand.Source }
$pythonRuntime = $null
foreach ($candidate in $candidates) {
  if (Test-Path -LiteralPath $candidate) {
    try { & $candidate --version 2>$null; if ($LASTEXITCODE -eq 0) { $pythonRuntime=$candidate; break } } catch {}
  }
}
if (!$pythonRuntime) { throw "Python 3 was not found. Set up Python before running the design checks." }
$env:IMPECCABLE_HOME = Join-Path $projectRoot '.tools\impeccable-cache'
$env:PYTHONUTF8 = '1'
New-Item -ItemType Directory -Force -Path '.tools' | Out-Null
& '.agents\skills\impeccable\scripts\impeccable.cmd' engine-probe
if ($LASTEXITCODE -ne 0) { throw "The pinned Impeccable engine is unavailable." }
$findings = & '.agents\skills\impeccable\scripts\impeccable.cmd' detect --json src/components src/app
$detectorExit = $LASTEXITCODE
[IO.File]::WriteAllText((Join-Path $projectRoot '.tools\impeccable-detect.json'), ($findings -join [Environment]::NewLine), [Text.UTF8Encoding]::new($false))
if ($detectorExit -ne 0) { throw "Impeccable detected findings. Read .tools/impeccable-detect.json." }
& $pythonRuntime -X utf8 '.agents/skills/ui-ux-pro-max/scripts/search.py' 'validation error feedback' --domain ux
if ($LASTEXITCODE -ne 0) { throw "UI UX Pro Max research failed." }
& $pythonRuntime -X utf8 -I '.agents/skills/uiux-orchestrator/scripts/probe-runtime.py' --min-node 22
if ($LASTEXITCODE -ne 0) { throw "Node runtime probe failed." }
& $pythonRuntime -X utf8 -I '.agents/skills/uiux-orchestrator/scripts/check-orchestration.py' --help
if ($LASTEXITCODE -ne 0) { throw "Orchestration checker cannot run." }
if ($Record) {
  & $pythonRuntime -X utf8 -I '.agents/skills/uiux-orchestrator/scripts/check-orchestration.py' $Record
  if ($LASTEXITCODE -ne 0) { throw "The supplied full-design execution record did not pass." }
}
Write-Output 'Design tools are operational. Detector found no issues. Full-design records are checked only when supplied with -Record.'
