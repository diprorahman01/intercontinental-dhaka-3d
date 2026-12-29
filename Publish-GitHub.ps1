$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$repo = 'diprorahman01/intercontinental-dhaka-3d'
if (!(Get-Command gh -ErrorAction SilentlyContinue) -or !(Get-Command git -ErrorAction SilentlyContinue)) { throw 'Install Git and GitHub CLI, then reopen PowerShell.' }
$login = gh api user --jq .login
if ($LASTEXITCODE -ne 0 -or $login -ne 'diprorahman01') { throw 'Run gh auth login as diprorahman01 before publishing.' }
$target = Join-Path ([System.IO.Path]::GetTempPath()) ('hotel-' + [guid]::NewGuid())
gh repo clone $repo $target
if ($LASTEXITCODE -ne 0) { throw 'Clone failed.' }
if (@(git -C $target ls-files | Where-Object { $_ -ne 'README.md' }).Count -gt 0) { throw 'Repository already contains source. Review it manually to avoid overwriting work.' }
foreach ($line in Get-Content -LiteralPath 'source-files.txt') {
  $dest = Join-Path $target $line
  New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
  Copy-Item -LiteralPath $line -Destination $dest
}
git -C $target add --all
if ($LASTEXITCODE -ne 0) { throw 'Staging failed.' }
git -C $target -c user.name=diprorahman01 -c user.email=diprorahman01@users.noreply.github.com commit -m 'Add independent Dhaka hotel 3D tour and demo booking app'
if ($LASTEXITCODE -ne 0) { throw 'Commit failed.' }
git -C $target -c 'credential.helper=!gh auth git-credential' push origin HEAD:main
if ($LASTEXITCODE -ne 0) { throw 'Push failed.' }
Write-Host "Published to https://github.com/$repo"
