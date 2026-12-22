Add-Type -AssemblyName System.Drawing

$SRC = "C:\Users\Admin\Desktop\nemo's22nd\new"
$OUT = "C:\Users\Admin\Desktop\nemo's22nd\tools\boxes"
New-Item -ItemType Directory -Force -Path $OUT | Out-Null

$STEP = 3   # sample every 3px

function Detect-Objects([string]$path) {
  $bmp = [System.Drawing.Bitmap]::FromFile($path)
  $W = $bmp.Width; $H = $bmp.Height
  $gw = [int][math]::Ceiling($W / $STEP)
  $gh = [int][math]::Ceiling($H / $STEP)

  # sample grid
  $grid = New-Object 'int[,]' $gw, $gh
  $visited = New-Object 'bool[,]' $gw, $gh
  for ($x = 0; $x -lt $gw; $x++) {
    for ($y = 0; $y -lt $gh; $y++) {
      $px = [math]::Min($W - 1, $x * $STEP + 1)
      $py = [math]::Min($H - 1, $y * $STEP + 1)
      $c = $bmp.GetPixel($px, $py)
      $grid[$x, $y] = ($c.R -shl 16) -bor ($c.G -shl 8) -bor $c.B
    }
  }

  # background color = median-ish of border ring (use average)
  $sr = 0; $sg = 0; $sb = 0; $n = 0
  for ($x = 0; $x -lt $gw; $x++) {
    foreach ($y in @(0, 1, ($gh - 2), ($gh - 1))) {
      $v = $grid[$x, $y]; $sr += ($v -shr 16); $sg += (($v -shr 8) -band 255); $sb += ($v -band 255); $n++
    }
  }
  for ($y = 0; $y -lt $gh; $y++) {
    foreach ($x in @(0, 1, ($gw - 2), ($gw - 1))) {
      $v = $grid[$x, $y]; $sr += ($v -shr 16); $sg += (($v -shr 8) -band 255); $sb += ($v -band 255); $n++
    }
  }
  $br = [int]($sr / $n); $bg = [int]($sg / $n); $bb = [int]($sb / $n)

  $TOL = 34
  $objs = New-Object System.Collections.ArrayList

  for ($x = 0; $x -lt $gw; $x++) {
    for ($y = 0; $y -lt $gh; $y++) {
      if ($visited[$x, $y]) { continue }
      $v = $grid[$x, $y]
      $r = $v -shr 16; $g2 = ($v -shr 8) -band 255; $b2 = $v -band 255
      $dr = $r - $br; $dg = $g2 - $bg; $db = $b2 - $bb
      $dist = [math]::Sqrt($dr * $dr + $dg * $dg + $db * $db)
      if ($dist -lt $TOL) { $visited[$x, $y] = $true; continue }

      # BFS flood fill
      $queue = New-Object System.Collections.Queue
      $queue.Enqueue(@($x, $y))
      $visited[$x, $y] = $true
      $minX = $x; $maxX = $x; $minY = $y; $maxY = $y; $count = 0
      while ($queue.Count -gt 0) {
        $cur = $queue.Dequeue()
        $cx = $cur[0]; $cy = $cur[1]; $count++
        if ($cx -lt $minX) { $minX = $cx }; if ($cx -gt $maxX) { $maxX = $cx }
        if ($cy -lt $minY) { $minY = $cy }; if ($cy -gt $maxY) { $maxY = $cy }
        foreach ($d in @(@(-1,0),@(1,0),@(0,-1),@(0,1))) {
          $nx = $cx + $d[0]; $ny = $cy + $d[1]
          if ($nx -lt 0 -or $ny -lt 0 -or $nx -ge $gw -or $ny -ge $gh) { continue }
          if ($visited[$nx, $ny]) { continue }
          $nv = $grid[$nx, $ny]
          $nr = $nv -shr 16; $ng = ($nv -shr 8) -band 255; $nb = $nv -band 255
          $dr2 = $nr - $br; $dg2 = $ng - $bg; $db2 = $nb - $bb
          $d2 = [math]::Sqrt($dr2 * $dr2 + $dg2 * $dg2 + $db2 * $db2)
          if ($d2 -lt $TOL) { $visited[$nx, $ny] = $true; continue }
          $visited[$nx, $ny] = $true
          $queue.Enqueue(@($nx, $ny))
        }
      }
      if ($count -ge 25) {
        [void]$objs.Add([pscustomobject]@{
          x = [int]($minX * $STEP); y = [int]($minY * $STEP)
          w = [int](($maxX - $minX + 1) * $STEP); h = [int](($maxY - $minY + 1) * $STEP)
          px = $count
        })
      }
    }
  }
  $bmp.Dispose()
  # sort by y then x
  return @($objs | Sort-Object y, x)
}

foreach ($n in 1..8) {
  $p = Join-Path $SRC "$n.png"
  $res = Detect-Objects $p
  $res | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $OUT "$n.json")
  "=== $n.png : $($res.Count) objects ==="
  $i = 0
  foreach ($o in $res) { $i++; "  [{0}] x={1} y={2} w={3} h={4} px={5}" -f $i, $o.x, $o.y, $o.w, $o.h, $o.px }
}
