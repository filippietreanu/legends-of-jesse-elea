# several pictures on one sheet: python3 sheet.py out.jpg cols width pic pic …
import sys; from PIL import Image
o, c, W = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); L = [Image.open(f).convert('RGB') for f in sys.argv[4:]]; L = [a.resize((W, int(W * a.height / a.width)), Image.LANCZOS) for a in L]; rows = [L[i:i + c] for i in range(0, len(L), c)]; H = [max(a.height for a in r) for r in rows]; s = Image.new('RGB', (W * c + 8 * (c - 1), sum(H) + 8 * (len(H) - 1)), (255, 0, 255)); y = 0
for r, h in zip(rows, H):
    for i, a in enumerate(r): s.paste(a, (i * (W + 8), y))
    y += h + 8
s.save(o, quality=88); print(s.size)
