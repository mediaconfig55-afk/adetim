Add-Type -AssemblyName System.Drawing
$files = @('adaptive-icon.png', 'splash-icon.png', 'icon.png')
foreach ($f in $files) {
    $path = "c:\Users\VAS6150F\Desktop\ADET\assets\images\$f"
    if (Test-Path $path) {
        $img = [System.Drawing.Image]::FromFile($path)
        $img.Save("$path.tmp", [System.Drawing.Imaging.ImageFormat]::Png)
        $img.Dispose()
        Remove-Item $path -Force
        Rename-Item "$path.tmp" $f
        Write-Host "Converted $f to proper PNG"
    }
}
