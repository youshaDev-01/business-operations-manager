$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$release = Join-Path $root 'release'
New-Item -ItemType Directory -Path $release -Force | Out-Null
foreach ($name in @('demo','buyer','online','source')) {
    $dest = Join-Path $release ("Clover-$name.zip")
    $base = $root
    if ($name -eq 'source') {
        $files = @('package.json','package-lock.json','build.cjs','vercel.json','.env.example','.gitignore','.vercelignore','DEPLOYMENT.md')
        foreach ($folder in @('src','tests','tools')) {
            $files += Get-ChildItem -LiteralPath (Join-Path $root $folder) -File |
                Where-Object { $_.Extension -in '.js','.cjs','.css','.html','.woff2','.txt','.ps1' } |
                ForEach-Object { $_.FullName.Substring($root.Length+1) }
        }
    } else {
        $base = Join-Path $root "dist\$name"
        $files = @('index.html','manifest.webmanifest','sw.js','icon-32.png','icon-180.png','icon-192.png','icon-512.png','icon-512-maskable.png','vercel.json')
        if ($name -eq 'buyer') { $files += 'Start here.txt' }
    }
    $stage = Join-Path $release ([System.IO.Path]::GetRandomFileName())
    $zip = [System.IO.Compression.ZipFile]::Open($stage,[System.IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($file in $files) {
            $src = Join-Path $base $file
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$src,$file.Replace('\','/')) | Out-Null
        }
    } finally { $zip.Dispose() }
    $check = [System.IO.Compression.ZipFile]::OpenRead($stage)
    try {
        if ($check.Entries.Count -ne $files.Count) {throw 'Incorrect archive entry count'}
        foreach ($part in $check.Entries) {
            $stream = $part.Open()
            try {
                $actual = Get-FileHash -Algorithm SHA256 -InputStream $stream
                $expected = Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $base $part.FullName)
                if ($actual.Hash -ne $expected.Hash) {throw "Failed to verify $($part.FullName)"}
            } finally { $stream.Dispose() }
        }
    } finally { $check.Dispose() }
    Move-Item -LiteralPath $stage -Destination $dest -Force
    Write-Output "Verified $dest"
}
