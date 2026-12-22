Add-Type -AssemblyName System.Drawing

# Removes the flat grey studio background from the bouquet sheet and writes a
# tight-cropped, fully transparent PNG to public/assets/bouquet.png
#
# The pixel work runs in C# (compiled on the fly) — the pure-PowerShell
# version took ~50 minutes on the 1024x1536 source and hit an indexing bug
# in the feather pass. Same algorithm, same thresholds:
#   1. grey key over every pixel
#   2. flood fill from the border through the key
#   3. enclosed grey patches (gaps between stems)
#   4. alpha, erode the 1px fringe, feather 3x3
#   5. write alpha back, tight crop, save PNG + report
$ROOT    = "C:\Users\Admin\Desktop\nemo's22nd"
$srcPath = Join-Path $ROOT "new\6.png"
$outPath = Join-Path $ROOT "public\assets\bouquet.png"
if (Test-Path $outPath) { Copy-Item $outPath ($outPath + ".old") -Force }

$cs = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Text;

public static class BouquetCut
{
    static void Enqueue(byte[] key, bool[] bg, Queue<int> q, int p)
    {
        if (key[p] == 1 && !bg[p]) { bg[p] = true; q.Enqueue(p); }
    }

    public static string Run(string srcPath, string outPath)
    {
        Bitmap bmp = new Bitmap(srcPath);
        int W = bmp.Width, H = bmp.Height, N = W * H;
        BitmapData data = bmp.LockBits(new Rectangle(0, 0, W, H),
            ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int stride = data.Stride;
        byte[] bytes = new byte[stride * H];
        Marshal.Copy(data.Scan0, bytes, 0, bytes.Length);
        bmp.UnlockBits(data);

        byte[] key = new byte[N];
        bool[] bg = new bool[N];
        byte[] alpha = new byte[N];

        // pass 1: grey key
        for (int j = 0; j < H; j++)
        {
            int row = j * W, bo = j * stride;
            for (int i = 0; i < W; i++)
            {
                int idx = bo + i * 4;
                int b = bytes[idx], g = bytes[idx + 1], r = bytes[idx + 2];
                int mx = r > g ? r : g; if (b > mx) mx = b;
                int mn = r < g ? r : g; if (b < mn) mn = b;
                int lum = (r * 299 + g * 587 + b * 114) / 1000;
                if (mx - mn <= 20 && lum >= 130 && lum <= 225) key[row + i] = 1;
            }
        }

        // pass 2: flood fill from the border through the key
        Queue<int> q = new Queue<int>();
        for (int i = 0; i < W; i++)
        {
            Enqueue(key, bg, q, i);
            Enqueue(key, bg, q, (H - 1) * W + i);
        }
        for (int j = 0; j < H; j++)
        {
            Enqueue(key, bg, q, j * W);
            Enqueue(key, bg, q, j * W + W - 1);
        }
        while (q.Count > 0)
        {
            int p = q.Dequeue();
            int x = p % W, y = p / W;
            if (x > 0) Enqueue(key, bg, q, p - 1);
            if (x < W - 1) Enqueue(key, bg, q, p + 1);
            if (y > 0) Enqueue(key, bg, q, p - W);
            if (y < H - 1) Enqueue(key, bg, q, p + W);
        }

        // pass 3: enclosed grey patches (gaps between stems)
        for (int j = 0; j < H; j++)
        {
            int row = j * W, bo = j * stride;
            for (int i = 0; i < W; i++)
            {
                int p = row + i;
                if (bg[p]) continue;
                int idx = bo + i * 4;
                int b = bytes[idx], g = bytes[idx + 1], r = bytes[idx + 2];
                int mx = r > g ? r : g; if (b > mx) mx = b;
                int mn = r < g ? r : g; if (b < mn) mn = b;
                int lum = (r * 299 + g * 587 + b * 114) / 1000;
                if (mx - mn <= 8 && lum >= 150 && lum <= 215) bg[p] = true;
            }
        }

        // pass 4a: alpha
        for (int p = 0; p < N; p++) alpha[p] = bg[p] ? (byte)0 : (byte)255;

        // pass 4b: erode the fringe (opaque pixel with >=2 transparent
        // 4-neighbours is a grey halo pixel -> drop it)
        byte[] erode = (byte[])alpha.Clone();
        for (int j = 1; j < H - 1; j++)
        {
            int row = j * W;
            for (int i = 1; i < W - 1; i++)
            {
                int p = row + i;
                if (alpha[p] == 0) continue;
                int t = 0;
                if (alpha[p - 1] == 0) t++;
                if (alpha[p + 1] == 0) t++;
                if (alpha[p - W] == 0) t++;
                if (alpha[p + W] == 0) t++;
                if (t >= 2) erode[p] = 0;
            }
        }
        alpha = erode;

        // pass 4c: feather - one 3x3 blur of alpha, only where it changes
        byte[] feather = (byte[])alpha.Clone();
        for (int j = 1; j < H - 1; j++)
        {
            int row = j * W;
            for (int i = 1; i < W - 1; i++)
            {
                int p = row + i;
                int a = alpha[p];
                if (a == 0 || a == 255)
                {
                    if (alpha[p - 1] == a && alpha[p + 1] == a &&
                        alpha[p - W] == a && alpha[p + W] == a) continue;
                }
                int sum = a + alpha[p - 1] + alpha[p + 1] + alpha[p - W] + alpha[p + W] +
                          alpha[p - W - 1] + alpha[p - W + 1] + alpha[p + W - 1] + alpha[p + W + 1];
                feather[p] = (byte)(sum / 9);
            }
        }
        alpha = feather;

        // pass 4d: decontaminate the edge ring — un-mix the grey studio
        // background out of every semi-transparent pixel (alpha blending
        // bakes the bg colour into the RGB, which is what a halo is), then
        // iteratively drop any background-grey pixels still sitting at the
        // boundary (green guard keeps grey-green foliage from being eaten)
        int bR = 185, bG = 180, bB = 180;
        for (int j = 0; j < H; j++)
        {
            int row = j * W, bo = j * stride;
            for (int i = 0; i < W; i++)
            {
                int p = row + i;
                int a = alpha[p];
                if (a == 0 || a >= 250) continue;
                int idx = bo + i * 4;
                int b = bytes[idx], g = bytes[idx + 1], r = bytes[idx + 2];
                double af = a / 255.0;
                int nr = (int)Math.Round((r - (1 - af) * bR) / af);
                int ng = (int)Math.Round((g - (1 - af) * bG) / af);
                int nb = (int)Math.Round((b - (1 - af) * bB) / af);
                bytes[idx] = (byte)(nb < 0 ? 0 : (nb > 255 ? 255 : nb));
                bytes[idx + 1] = (byte)(ng < 0 ? 0 : (ng > 255 ? 255 : ng));
                bytes[idx + 2] = (byte)(nr < 0 ? 0 : (nr > 255 ? 255 : nr));
            }
        }
        // opaque pixels at the cut boundary are the source photo's own
        // antialiased silhouette — background blended in at full alpha, so
        // un-mix those too (assumes ~50/50 coverage, clamped)
        for (int j = 0; j < H; j++)
        {
            int row = j * W, bo = j * stride;
            for (int i = 0; i < W; i++)
            {
                int p = row + i;
                if (alpha[p] < 250) continue;
                bool edge = (i > 0 && alpha[p - 1] < 128) || (i < W - 1 && alpha[p + 1] < 128) ||
                            (j > 0 && alpha[p - W] < 128) || (j < H - 1 && alpha[p + W] < 128);
                if (!edge) continue;
                int idx = bo + i * 4;
                int nr = bytes[idx + 2] * 2 - bR;
                int ng = bytes[idx + 1] * 2 - bG;
                int nb = bytes[idx] * 2 - bB;
                bytes[idx] = (byte)(nb < 0 ? 0 : (nb > 255 ? 255 : nb));
                bytes[idx + 1] = (byte)(ng < 0 ? 0 : (ng > 255 ? 255 : ng));
                bytes[idx + 2] = (byte)(nr < 0 ? 0 : (nr > 255 ? 255 : nr));
            }
        }
        for (int iter = 0; iter < 3; iter++)
        {
            bool changed = false;
            for (int j = 0; j < H; j++)
            {
                int row = j * W, bo = j * stride;
                for (int i = 0; i < W; i++)
                {
                    int p = row + i;
                    if (alpha[p] == 0) continue;
                    int idx = bo + i * 4;
                    int b = bytes[idx], g = bytes[idx + 1], r = bytes[idx + 2];
                    int mx = r > g ? r : g; if (b > mx) mx = b;
                    int mn = r < g ? r : g; if (b < mn) mn = b;
                    int lum = (r * 299 + g * 587 + b * 114) / 1000;
                    int d = Math.Abs(r - bR) + Math.Abs(g - bG) + Math.Abs(b - bB);
                    if ((mx - mn) > 20 || lum < 140 || lum > 220 || d >= 75) continue;
                    if (g > r && g > b) continue; // greenish = foliage, not bg
                    bool edge = (i > 0 && alpha[p - 1] < 128) || (i < W - 1 && alpha[p + 1] < 128) ||
                                (j > 0 && alpha[p - W] < 128) || (j < H - 1 && alpha[p + W] < 128);
                    if (edge) { alpha[p] = 0; bytes[idx + 3] = 0; changed = true; }
                }
            }
            if (!changed) break;
        }

        // pass 5a: bake alpha into the RGBA byte buffer
        for (int j = 0; j < H; j++)
        {
            int row = j * W, bo = j * stride;
            for (int i = 0; i < W; i++) bytes[bo + i * 4 + 3] = alpha[row + i];
        }

        // pass 5b: tight bbox of visible pixels
        int minX = W, maxX = -1, minY = H, maxY = -1;
        for (int j = 0; j < H; j++)
        {
            int row = j * W;
            for (int i = 0; i < W; i++)
            {
                if (alpha[row + i] > 8)
                {
                    if (i < minX) minX = i;
                    if (i > maxX) maxX = i;
                    if (j < minY) minY = j;
                    if (j > maxY) maxY = j;
                }
            }
        }
        if (maxX < 0) { bmp.Dispose(); return "FAILED: nothing visible left after keying"; }
        int cropW = maxX - minX + 1, cropH = maxY - minY + 1;

        // build the crop by hand: the source has no alpha channel, so writing
        // back through bmp would drop it on unlock — always write a fresh
        // 32bppArgb bitmap from the RGBA buffer instead
        Bitmap crop = new Bitmap(cropW, cropH, PixelFormat.Format32bppArgb);
        BitmapData cd = crop.LockBits(new Rectangle(0, 0, cropW, cropH),
            ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
        byte[] cb = new byte[cd.Stride * cropH];
        for (int j = 0; j < cropH; j++)
        {
            int src = (minY + j) * stride + minX * 4;
            int dst = j * cd.Stride;
            for (int i = 0; i < cropW * 4; i++) cb[dst + i] = bytes[src + i];
        }
        Marshal.Copy(cb, 0, cd.Scan0, cb.Length);
        crop.UnlockBits(cd);
        crop.Save(outPath, ImageFormat.Png);

        // report: sampled transparency + greyish fringe along the new edge
        int tot = 0, trans = 0;
        for (int j = 0; j < H; j += 5)
        {
            int row = j * W;
            for (int i = 0; i < W; i += 5) { tot++; if (alpha[row + i] < 16) trans++; }
        }
        int fringe = 0, fringeTot = 0;
        for (int j = 1; j < H - 1; j++)
        {
            int row = j * W, bo = j * stride;
            for (int i = 1; i < W - 1; i++)
            {
                int p = row + i;
                if (alpha[p] > 8)
                {
                    if (alpha[p - 1] < 8 || alpha[p + 1] < 8 ||
                        alpha[p - W] < 8 || alpha[p + W] < 8)
                    {
                        fringeTot++;
                        int idx = bo + i * 4;
                        int b = bytes[idx], g = bytes[idx + 1], r = bytes[idx + 2];
                        int mx = r > g ? r : g; if (b > mx) mx = b;
                        int mn = r < g ? r : g; if (b < mn) mn = b;
                        int lum = (r * 299 + g * 587 + b * 114) / 1000;
                        if (mx - mn <= 22 && lum >= 125 && lum <= 230) fringe++;
                    }
                }
            }
        }

        StringBuilder sb = new StringBuilder();
        sb.AppendLine("source      : " + W + "x" + H);
        sb.AppendLine("cropped     : " + cropW + "x" + cropH + "  at (" + minX + "," + minY + ")");
        sb.AppendLine(String.Format("transparent : {0:P1} of sampled pixels", (double)trans / tot));
        sb.AppendLine("edge pixels : " + fringeTot + "   greyish fringe left: " + fringe);
        sb.AppendLine("saved       : " + outPath);

        bmp.Dispose();
        crop.Dispose();
        return sb.ToString();
    }
}
"@

Add-Type -TypeDefinition $cs -ReferencedAssemblies "System.dll", "System.Drawing.dll"
$report = [BouquetCut]::Run($srcPath, $outPath)
$report
