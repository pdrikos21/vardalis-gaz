# =====================================================================
#  Publish a new version of the site to the server (wave 9.3).
#  Run from the project folder on the development PC:
#
#    powershell -ExecutionPolicy Bypass -File deploy\publish.ps1 -Server 49.12.34.56
#
#   1. Refuses to run with uncommitted changes: only what is in git goes
#      live, and the version name is the commit hash (e.g. 3f2a9c1).
#   2. Builds the image here (a 4 GB server struggles to build Next.js).
#   3. Uploads the settings (compose.yml, Caddyfile, scripts) and the image.
#   4. On the server, server/update.sh takes a backup, starts the new
#      version, waits for /api/health and rolls back if it is not healthy.
#
#  The server's deploy/.env (passwords) is never touched.
#
#  This file is ASCII only on purpose: Windows PowerShell 5.1 reads .ps1
#  files without a BOM as ANSI, and Greek UTF-8 bytes would break parsing.
# =====================================================================
param(
    # The server's IP address or host name.
    [Parameter(Mandatory = $true)][string]$Server,
    # The server user created by server/setup.sh.
    [string]$User = 'deploy'
)
$ErrorActionPreference = 'Stop'

# Runs a native command and stops everything if it fails.
function Invoke-Native {
    param([string]$What, [scriptblock]$Cmd)
    Write-Host ''
    Write-Host ">>> $What" -ForegroundColor Cyan
    & $Cmd
    if ($LASTEXITCODE -ne 0) { throw "Failed: $What (exit $LASTEXITCODE)" }
}

# The project folder (one level above deploy).
Set-Location (Split-Path -Parent $PSScriptRoot)

# 1. Only committed code goes live.
$dirty = git status --porcelain
if ($dirty) { throw 'There are uncommitted changes. Commit first, then publish.' }
$version = (git rev-parse --short HEAD).Trim()
$target = "$User@$Server"
$tar = Join-Path $env:TEMP "vardalis-gaz-$version.tar"
$remoteTar = "/tmp/vardalis-gaz-$version.tar"
Write-Host "Version $version -> $target" -ForegroundColor Yellow

try {
    # 2. The image, for the server's CPU (x86_64).
    Invoke-Native 'Build the image' { docker build --platform linux/amd64 -t "vardalis-gaz:$version" . }
    Invoke-Native 'Save the image to a file' { docker save -o $tar "vardalis-gaz:$version" }

    # 3. Settings and image to the server (-C compresses during transfer).
    Invoke-Native 'Create the folder on the server' { ssh $target 'mkdir -p /opt/vardalis-gaz/deploy' }
    Invoke-Native 'Upload the settings' {
        scp -r deploy/compose.yml deploy/Caddyfile deploy/.env.example deploy/backup deploy/server "${target}:/opt/vardalis-gaz/deploy/"
    }
    Invoke-Native 'Upload the image (a few minutes)' { scp -C $tar "${target}:$remoteTar" }

    # 4. The update on the server.
    Invoke-Native 'Update on the server' { ssh $target "bash /opt/vardalis-gaz/deploy/server/update.sh $remoteTar $version" }
    Write-Host ''
    Write-Host "Done: version $version is live." -ForegroundColor Green
} finally {
    if (Test-Path -LiteralPath $tar) { Remove-Item -LiteralPath $tar }
}
