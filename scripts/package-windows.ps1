$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$artifacts = Join-Path $root 'artifacts'
$stage = Join-Path $artifacts 'offline-paipan-win-x64'
$archive = Join-Path $artifacts 'offline-paipan-win-x64.zip'

if (!(Test-Path -LiteralPath (Join-Path $root 'docs\index.html'))) {
    throw 'Run npm run build first.'
}

New-Item -ItemType Directory -Force -Path $stage | Out-Null
$env:GOOS = 'windows'
$env:GOARCH = 'amd64'
$env:CGO_ENABLED = '0'
go build -trimpath -o (Join-Path $stage 'OfflinePaipan.exe') (Join-Path $root 'launcher\main.go')
if ($LASTEXITCODE -ne 0) { throw 'Failed to build OfflinePaipan.exe.' }

$stagedSite = Join-Path $stage 'docs'
if (Test-Path -LiteralPath $stagedSite) {
    $stageDir = Get-Item -LiteralPath $stage
    $artifactsDir = Get-Item -LiteralPath $artifacts
    $site = Get-Item -LiteralPath $stagedSite
    $reparsePoint = [IO.FileAttributes]::ReparsePoint
    if ($site.Parent.FullName -ne $stageDir.FullName -or $stageDir.Parent.FullName -ne $artifactsDir.FullName -or
        (($site.Attributes -bor $stageDir.Attributes -bor $artifactsDir.Attributes) -band $reparsePoint)) {
        throw 'Refusing to replace an unexpected staging directory.'
    }
    Remove-Item -LiteralPath $site.FullName -Recurse -Force
}
Copy-Item -LiteralPath (Join-Path $root 'docs') -Destination $stage -Recurse -Force
Copy-Item -LiteralPath (Join-Path $root 'README.md') -Destination $stage -Force
Compress-Archive -LiteralPath $stage -DestinationPath $archive -Force
Get-FileHash -Algorithm SHA256 -LiteralPath $archive
