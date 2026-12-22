Add-Type -AssemblyName System.Drawing

$ROOT  = "C:\Users\Admin\Desktop\nemo's22nd"
$SRC   = Join-Path $ROOT "new"
$ASSETS = Join-Path $ROOT "public\assets"
New-Item -ItemType Directory -Force -Path $ASSETS | Out-Null

# ---------------------------------------------------------------- helpers
function Get-Bmp([string]$p) { [System.Drawing.Bitmap]::FromFile($p) }

function Get-BgColor([System.Drawing.Bitmap]$b, [int]$x, [int]$y, [int]$w, [int]$h) {
  $W=$b.Width; $H=$b.Height
  $rx=[math]::Min($x+$w-1,$W-1); $ry=[math]::Min($y+$h-1,$H-1)
  $rs=@();$gs=@();$bs=@()
  for($i=$x;$i -le $rx;$i+=2){ foreach($j in @($y, $ry)) { $c=$b.GetPixel($i,$j); $rs+=$c.R;$gs+=$c.G;$bs+=$c.B } }
  for($j=$y;$j -le $ry;$j+=2){ foreach($i2 in @($x, $rx)) { $c=$b.GetPixel($i2,$j); $rs+=$c.R;$gs+=$c.G;$bs+=$c.B } }
  if($rs.Count -eq 0){ return [pscustomobject]@{R=196;G=196;B=196} }
  $rs=[int[]]($rs | Sort-Object); $gs=[int[]]($gs | Sort-Object); $bs=[int[]]($bs | Sort-Object)
  $m=[int]($rs.Count/2)
  return [pscustomobject]@{R=$rs[$m];G=$gs[$m];B=$bs[$m]}
}

# tight bbox of non-background content inside a region
function Get-TightBox([System.Drawing.Bitmap]$b, [int]$x, [int]$y, [int]$w, [int]$h, [int]$tol=34, [int]$minPix=12) {
  $W=$b.Width; $H=$b.Height
  if($x -ge $W -or $y -ge $H){ return $null }
  $w=[math]::Min($w,$W-$x); $h=[math]::Min($h,$H-$y)
  $bg = Get-BgColor $b $x $y $w $h
  $minX=1e9;$minY=1e9;$maxX=-1;$maxY=-1
  for($i=$x;$i -lt ($x+$w);$i++){
    for($j=$y;$j -lt ($y+$h);$j++){
      $c=$b.GetPixel($i,$j)
      $dr=$c.R-$bg.R; $dg=$c.G-$bg.G; $db=$c.B-$bg.B
      $d=[math]::Sqrt($dr*$dr+$dg*$dg+$db*$db)
      if($d -gt $tol){
        if($i -lt $minX){$minX=$i}; if($i -gt $maxX){$maxX=$i}
        if($j -lt $minY){$minY=$j}; if($j -gt $maxY){$maxY=$j}
      }
    }
  }
  if($maxX -lt 0){ return $null }
  return [pscustomobject]@{ x=[int]$minX; y=[int]$minY; w=[int]($maxX-$minX+1); h=[int]($maxY-$minY+1) }
}

# crop + optional background removal (flood fill from border) + feather
function Export-Asset([System.Drawing.Bitmap]$src, [string]$name, [int]$x,[int]$y,[int]$w,[int]$h, [bool]$cutBg=$true, [int]$tol=34) {
  $rect = New-Object System.Drawing.Rectangle($x,$y,$w,$h)
  $crop = $src.Clone($rect, $src.PixelFormat)

  if($cutBg){
    $bg = Get-BgColor $src $x $y $w $h
    $data = $crop.LockBits((New-Object System.Drawing.Rectangle(0,0,$w,$h)), [System.Drawing.Imaging.ImageLockMode]::ReadWrite, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $stride = $data.Stride
    $bytes = New-Object byte[] ($stride*$h)
    [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $bytes, 0, $bytes.Length)

    $visited = New-Object 'bool[,]' $w,$h
    $queue = New-Object System.Collections.Queue
    # seed from all border pixels that look like background
    for($i=0;$i -lt $w;$i++){ $queue.Enqueue(@($i,0)); $queue.Enqueue(@($i,$h-1)) }
    for($j=0;$j -lt $h;$j++){ $queue.Enqueue(@(0,$j)); $queue.Enqueue(@($w-1,$j)) }

    while($queue.Count -gt 0){
      $p=$queue.Dequeue(); $i=$p[0]; $j=$p[1]
      if($i -lt 0 -or $j -lt 0 -or $i -ge $w -or $j -ge $h){ continue }
      if($visited[$i,$j]){ continue }
      $visited[$i,$j]=$true
      $idx = $j*$stride + $i*4
      $b0=$bytes[$idx]; $g0=$bytes[$idx+1]; $r0=$bytes[$idx+2]
      $dr=$r0-$bg.R; $dg=$g0-$bg.G; $db=$b0-$bg.B
      $d=[math]::Sqrt($dr*$dr+$dg*$dg+$db*$db)
      if($d -gt $tol){ continue }     # not background -> stop flood
      $bytes[$idx+3]=0               # make transparent
      $nx1=$i+1; $nx2=$i-1; $ny1=$j+1; $ny2=$j-1
      $queue.Enqueue(@($nx1,$j)); $queue.Enqueue(@($nx2,$j))
      $queue.Enqueue(@($i,$ny1)); $queue.Enqueue(@($i,$ny2))
    }

    # feather: 2 passes of 3x3 blur on alpha only (keeps RGB intact)
    $alpha = New-Object 'byte[,]' $w,$h
    for($j=0;$j -lt $h;$j++){ for($i=0;$i -lt $w;$i++){ $alpha[$i,$j]=$bytes[$j*$stride+$i*4+3] } }
    for($pass=0;$pass -lt 2;$pass++){
      $tmp = New-Object 'byte[,]' $w,$h
      for($j=0;$j -lt $h;$j++){
        for($i=0;$i -lt $w;$i++){
          $sum=0;$cnt=0
          for($dj=-1;$dj -le 1;$dj++){ for($di=-1;$di -le 1;$di++){
            $ni=$i+$di; $nj=$j+$dj
            if($ni -lt 0 -or $nj -lt 0 -or $ni -ge $w -or $nj -ge $h){ continue }
            $sum+=$alpha[$ni,$nj]; $cnt++
          }}
          $tmp[$i,$j]=[byte]([int]($sum/$cnt))
        }
      }
      $alpha=$tmp
    }
    for($j=0;$j -lt $h;$j++){ for($i=0;$i -lt $w;$i++){ $bytes[$j*$stride+$i*4+3]=$alpha[$i,$j] } }

    [System.Runtime.InteropServices.Marshal]::Copy($bytes, 0, $data.Scan0, $bytes.Length)
    $crop.UnlockBits($data)
  }

  $outPath = Join-Path $ASSETS ($name + ".png")
  $crop.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $crop.Dispose()
  return $outPath
}

# ---------------------------------------------------------------- load sources
$S1 = Get-Bmp (Join-Path $SRC "1.png")   # heart closed/open
$S2 = Get-Bmp (Join-Path $SRC "2.png")   # envelope closed/open/long letter
$S3 = Get-Bmp (Join-Path $SRC "3.png")   # bow closed/open + mirror
$S4 = Get-Bmp (Join-Path $SRC "4.png")   # jar + chits + notes
$S5 = Get-Bmp (Join-Path $SRC "5.png")   # chart closed (+ open, unused)
$S6 = Get-Bmp (Join-Path $SRC "6.png")   # bouquet
$S7 = Get-Bmp (Join-Path $SRC "7.png")   # chart open board
$S8 = Get-Bmp (Join-Path $SRC "8.png")   # decor sheet

$manifest = @()
function Add-Asset([string]$n, $path) { if($path){ $script:manifest += ,@($n,$path) } else { "!! FAILED: $n" } }

# ---- gift 1 : chart ------------------------------------------------------
$box = Get-TightBox $S5 0 0 470 1024 34
Add-Asset "chart-closed" (Export-Asset $S5 "chart-closed" $box.x $box.y $box.w $box.h $true)
# board: keep whole image (wood desk), no cut
$manifest += ,@("chart-open", (Export-Asset $S7 "chart-open" 0 0 $S7.Width $S7.Height $false))

# ---- gift 2 : envelope ---------------------------------------------------
$box = Get-TightBox $S2 150 60 640 470 34
$manifest += ,@("envelope-closed", (Export-Asset $S2 "envelope-closed" $box.x $box.y $box.w $box.h $true))
$box = Get-TightBox $S2 820 0 660 520 34
$manifest += ,@("envelope-open", (Export-Asset $S2 "envelope-open" $box.x $box.y $box.w $box.h $true))
$box = Get-TightBox $S2 80 500 1420 520 34
$manifest += ,@("long-letter", (Export-Asset $S2 "long-letter" $box.x $box.y $box.w $box.h $true))

# ---- gift 3 : heart ------------------------------------------------------
$box = Get-TightBox $S1 20 90 600 830 34
$manifest += ,@("heart-closed", (Export-Asset $S1 "heart-closed" $box.x $box.y $box.w $box.h $true))
$box = Get-TightBox $S1 610 90 920 830 34
$manifest += ,@("heart-open", (Export-Asset $S1 "heart-open" $box.x $box.y $box.w $box.h $true))

# ---- gift 4 : bow + mirror ----------------------------------------------
$box = Get-TightBox $S3 0 180 550 680 34
$manifest += ,@("bow-closed", (Export-Asset $S3 "bow-closed" $box.x $box.y $box.w $box.h $true))
$box = Get-TightBox $S3 555 110 530 740 34
$manifest += ,@("bow-open", (Export-Asset $S3 "bow-open" $box.x $box.y $box.w $box.h $true))
$box = Get-TightBox $S3 1060 20 476 990 34
$manifest += ,@("mirror-frame", (Export-Asset $S3 "mirror-frame" $box.x $box.y $box.w $box.h $true))

# ---- gift 5 : jar + chits + notes ---------------------------------------
$box = Get-TightBox $S4 0 50 660 970 34
$manifest += ,@("jar", (Export-Asset $S4 "jar" $box.x $box.y $box.w $box.h $true))

$chitRegions = @(
  @(660,70,270,240), @(910,60,290,240), @(1170,70,250,240),
  @(670,280,270,250), @(920,280,270,250), @(1170,290,260,240)
)
$ci=1
foreach($r in $chitRegions){
  $box = Get-TightBox $S4 $r[0] $r[1] $r[2] $r[3] 30
  if($box){ $manifest += ,@("chit-$ci", (Export-Asset $S4 "chit-$ci" $box.x $box.y $box.w $box.h $true)) }
  $ci++
}
$noteRegions = @( @(600,545,340,400), @(900,545,330,400), @(1190,560,340,400) )
$ni=1
foreach($r in $noteRegions){
  $box = Get-TightBox $S4 $r[0] $r[1] $r[2] $r[3] 30
  if($box){ $manifest += ,@("note-$ni", (Export-Asset $S4 "note-$ni" $box.x $box.y $box.w $box.h $true)) }
  $ni++
}

# ---- gift 6 : bouquet ----------------------------------------------------
$box = Get-TightBox $S6 0 0 1024 1536 34
$manifest += ,@("bouquet", (Export-Asset $S6 "bouquet" $box.x $box.y $box.w $box.h $true))

# ---- decor sheet pieces --------------------------------------------------
$decor = @(
  # name,            x,   y,   w,   h
  @("corner-1",       10,  10,  300, 360),
  @("corner-2",      300,  20,  200, 290),
  @("corner-3",      505,  30,  265, 290),
  @("corner-4",      770,  30,  200, 320),
  @("corner-5",     1010,  30,  270, 310),
  @("corner-6",     1280,  30,  240, 310),
  @("lace-strip",     15, 330,  660, 145),
  @("pearl-strip",    15, 460,  660,  60),
  @("gingham-strip",  15, 505,  660, 100),
  @("floral-strip",   15, 595,  660, 110),
  @("tape-1",        700, 355,  200, 100),
  @("tape-2",        900, 355,  230, 100),
  @("tape-3",        700, 455,  200, 100),
  @("tape-4",        900, 455,  230, 110),
  @("tape-5",        700, 555,  200, 110),
  @("tape-6",        900, 555,  230, 110),
  @("heart-1",      1145, 340,  110,  90),
  @("heart-2",      1250, 340,  110,  90),
  @("star-1",       1345, 340,  100, 100),
  @("heart-3",      1145, 425,  110,  90),
  @("heart-4",      1250, 425,  110,  90),
  @("star-2",       1345, 425,  100, 100),
  @("flower-1",     1145, 505,  110, 100),
  @("flower-2",     1250, 505,  110, 100),
  @("star-3",       1345, 505,  100, 100),
  @("flower-3",     1145, 595,  120, 110),
  @("flower-4",     1255, 595,  120, 110),
  @("star-4",       1345, 595,  100, 100),
  @("torn-1",        20,  700,  220, 280),
  @("torn-2",       225,  700,  210, 280),
  @("torn-3",       415,  700,  220, 280),
  @("bow-maroon",   590,  700,  380, 300),
  @("bow-gingham",  950,  720,  230, 270),
  @("heart-tag",   1140,  720,  240, 290),
  @("sprig",       1340,  660,  200, 360)
)
foreach($d in $decor){
  $box = Get-TightBox $S8 $d[1] $d[2] $d[3] $d[4] 30
  if($box -and $box.w -gt 20 -and $box.h -gt 20){
    $manifest += ,@($d[0], (Export-Asset $S8 $d[0] $box.x $box.y $box.w $box.h $true))
  } else { "!! no content for " + $d[0] }
}

# ---- 22 flowers cropped from the bouquet --------------------------------
function Find-Flowers([System.Drawing.Bitmap]$b, [int]$count) {
  $x0=30;$y0=30;$x1=1000;$y1=1000
  $cell=36
  $cells=@()
  $cx=$x0
  while($cx -lt $x1){
    $cy=$y0
    while($cy -lt $y1){
      $blue=0;$tot=0
      for($i=$cx;$i -lt [math]::Min($cx+$cell,$x1);$i+=3){
        for($j=$cy;$j -lt [math]::Min($cy+$cell,$y1);$j+=3){
          $c=$b.GetPixel($i,$j); $tot++
          if(($c.B - $c.G) -gt 14 -and $c.B -gt 60){ $blue++ }
        }
      }
      if($tot -gt 0){
        $ratio=$blue/$tot
        if($ratio -gt 0.45){ $cells += [pscustomobject]@{ x=$cx; y=$cy; s=$ratio } }
      }
      $cy+=$cell
    }
    $cx+=$cell
  }
  # greedy pick with min separation
  $picked=@()
  foreach($c in ($cells | Sort-Object -Property s -Descending)){
    $ok=$true
    foreach($p in $picked){
      $dx=$p.x-$c.x; $dy=$p.y-$c.y
      if([math]::Sqrt($dx*$dx+$dy*$dy) -lt 88){ $ok=$false; break }
    }
    if($ok){ $picked += $c }
    if($picked.Count -ge $count){ break }
  }
  return $picked
}

$flowers = Find-Flowers $S6 22
"flowers found: $($flowers.Count)"
$fi=1
foreach($f in $flowers){
  # tighten around the blue mass inside a window
  $wx=[math]::Max(0,$f.x-28); $wy=[math]::Max(0,$f.y-28)
  $ww=[math]::Min(1024-$wx, 92); $hh=[math]::Min(1536-$wy, 92)
  $box = Get-TightBox $S6 $wx $wy $ww $hh 30
  if($null -eq $box -or $box.w -lt 24){ $box = [pscustomobject]@{ x=$f.x; y=$f.y; w=76; h=76 } }
  $size = [math]::Max($box.w, $box.h)
  $size = [math]::Min($size + 22, 150)
  $cx = [int]($box.x + $box.w/2); $cy=[int]($box.y + $box.h/2)
  $sx = [math]::Max(0, [math]::Min(1024-$size, $cx-[int]($size/2)))
  $sy = [math]::Max(0, [math]::Min(1536-$size, $cy-[int]($size/2)))
  $manifest += ,@("flower-$fi", (Export-Asset $S6 "flower-$fi" $sx $sy $size $size $false))
  $fi++
}

# ---- copy photos + logo --------------------------------------------------
Copy-Item (Join-Path $SRC "image_1.png") (Join-Path $ASSETS "photo-1.png") -Force
Copy-Item (Join-Path $SRC "image_2.png") (Join-Path $ASSETS "photo-2.png") -Force
Copy-Item (Join-Path $SRC "image_3.png") (Join-Path $ASSETS "photo-3.png") -Force
Copy-Item (Join-Path $ROOT "logo.png")    (Join-Path $ASSETS "logo.png") -Force
# vintage login background = photo-2 scene? use photo-3 (sunset) as warm bg
Copy-Item (Join-Path $SRC "image_3.png") (Join-Path $ASSETS "bg-vintage.png") -Force

foreach($s in @($S1,$S2,$S3,$S4,$S5,$S6,$S7,$S8)){ $s.Dispose() }

"---- exported $($manifest.Count) assets ----"
Get-ChildItem $ASSETS | Sort-Object Name | ForEach-Object { "{0}  {1}KB" -f $_.Name, [int]($_.Length/1024) }
