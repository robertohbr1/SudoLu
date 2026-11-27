$wsh = New-Object -ComObject WScript.Shell

$projectDir = "c:\Projetos\SudoLu"
$releaseDir = Join-Path $projectDir "release"
$targetExe = Join-Path $releaseDir "SudoLu.exe"
$iconPath = Join-Path $projectDir "sudolu.ico"

if (-not (Test-Path $targetExe)) {
    Write-Error "Executavel nao encontrado em '$targetExe'. Execute 'npm run build:desktop' antes de criar o atalho."
    exit 1
}

# Obter diretórios da Área de Trabalho
$desktopPaths = @(
    [Environment]::GetFolderPath("Desktop"),
    "$env:USERPROFILE\OneDrive\Área de Trabalho",
    "$env:USERPROFILE\Desktop"
) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) } | Select-Object -Unique | Where-Object { Test-Path $_ }

foreach ($desktop in $desktopPaths) {
    $shortcutPath = Join-Path $desktop "SudoLu.lnk"
    $shortcut = $wsh.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = $targetExe
    $shortcut.WorkingDirectory = $releaseDir
    $shortcut.Description = "SudoLu - Sudoku para PC"
    $shortcut.IconLocation = "$iconPath,0"
    $shortcut.Save()
    Write-Output "Atalho criado com sucesso em: $shortcutPath"
}
