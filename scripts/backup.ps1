Param(
  [string]$DestinationFolder = "$PSScriptRoot\..\backups"
)

$root = (Resolve-Path "$PSScriptRoot\..").Path
$projectName = Split-Path -Leaf $root
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$zipPath = Join-Path $DestinationFolder "$projectName-$timestamp.zip"

# Garantir pasta de backups
New-Item -ItemType Directory -Path $DestinationFolder -Force | Out-Null

# Pastas pesadas/excluídas do backup
$excludeDirs = @('node_modules', '.next', 'out', 'build', '.vercel', 'backups', 'dist', 'pnpm-store', 'coverage', '.git')

# Seleciona apenas arquivos fora das pastas excluídas
$files = Get-ChildItem -Path $root -Recurse -Force -File | Where-Object {
  $full = $_.FullName.ToLower()
  foreach ($ex in $excludeDirs) {
    if ($full -like "*\$ex\*") { return $false }
  }
  return $true
}

Compress-Archive -Path $files.FullName -DestinationPath $zipPath -Force

Write-Host "Backup criado:" $zipPath