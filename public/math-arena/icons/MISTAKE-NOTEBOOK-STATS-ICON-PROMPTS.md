# Mistake Notebook — stats-strip 3D icon prompts (optional)

Ye **optional** hai — [mistake-notebook/page.tsx](../../../src/app/student/math-arena/mistake-notebook/page.tsx)
ke naye stats strip (Total mistakes / Mastered / To review) me abhi
temporary lucide icons (`NotebookPen`, `Trophy`, `Target`) lage hain, jo
dikhte theek hain. Agar baaki pages (`progress.png`, `goals.png`, etc.)
jaisa hi 3D artwork chahiye to ye 3 prompts generate kar dena — page
pehle se hi fine hai, isliye koi jaldi nahi.

Har prompt ko GPT/Astra me **alag-alag, ek-ek karke** paste karna.

---

## Shared style brief (sabhi icons me ye common hai — same as the rest of Math Arena)

```
Style: Soft 3D clay / glossy plastic render icon, matte material with a
gentle specular highlight on the top-left and a soft rounded shadow
underneath. Chunky, friendly, rounded-corner shapes — no sharp edges,
no outlines, no flat vector look. Isometric-ish slight tilt (object
turned ~10-15° toward camera, not flat-on). Bright, saturated candy-like
colors. One or two small floating accent shapes (a tiny sparkle/shine
sliver, a little pill/leaf shape, or a motion-spark) placed near the
top-right of the main object for visual interest, matching the icon's
accent color family. Clean pure white / fully transparent background,
nothing else in frame. Soft studio lighting, subtle ambient occlusion,
subsurface-scattering-like soft plastic look (like Fluent 3D emoji /
Icons8 3D style). Square canvas, 1024x1024px, object centered and
filling about 70-80% of the frame, generous padding, PNG with
transparent background.
```

---

## 1. Total mistakes

File: `mistake-stat-total.png` · Accent: `#4F46E5` (indigo, matches the stat card's `bg-indigo-50 text-indigo-600`)

```
3D clay-style icon of a small chunky rounded spiral notebook with a
glossy indigo (#4F46E5) cover and a red pencil-cross/"X" mark doodled
on the top page corner, a tiny sparkle accent shape floating top-right.
Glossy soft plastic material, slight isometric tilt, soft shadow
underneath. Pure transparent background, centered, 1024x1024, no
outlines, no flat vector look — chunky soft 3D render like Fluent 3D
emoji style.
```

---

## 2. Mastered

File: `mistake-stat-mastered.png` · Accent: `#10B981` (emerald, matches the stat card's `bg-emerald-50 text-emerald-600`)

```
3D clay-style icon of a small rounded trophy cup, glossy emerald-green
(#10B981) body with a soft lighter-mint highlight band, two small
chunky handles on the sides, sitting on a short rounded white base,
a tiny checkmark accent shape floating top-right. Glossy soft plastic
material, slight isometric tilt, soft shadow underneath. Pure
transparent background, centered, 1024x1024, no outlines, no flat
vector look — chunky soft 3D render like Fluent 3D emoji style.
```

---

## 3. To review

File: `mistake-stat-review.png` · Accent: `#D97706` (amber, matches the stat card's `bg-amber-50 text-amber-600`)

```
3D clay-style icon of a chunky rounded archery-target/dartboard disc
in glossy amber (#D97706) and cream rings with a small dart stuck near
the center, a tiny sparkle/motion accent shape floating top-right.
Glossy soft plastic material, slight isometric tilt, soft shadow
underneath. Pure transparent background, centered, 1024x1024, no
outlines, no flat vector look — chunky soft 3D render like Fluent 3D
emoji style.
```

---

## Generate hone ke baad

Har PNG ko yahin is folder me save karna, exact filename ke saath:

```
worksheet/frontend/public/math-arena/icons/mistake-stat-total.png
worksheet/frontend/public/math-arena/icons/mistake-stat-mastered.png
worksheet/frontend/public/math-arena/icons/mistake-stat-review.png
```

Uske baad stats-strip ke teen lucide icons (`NotebookPen`, `Trophy`,
`Target`) ki jagah `<img src="/math-arena/icons/mistake-stat-*.png">`
use karna hai — ye code change main kar dunga jab images aa jayengi.
