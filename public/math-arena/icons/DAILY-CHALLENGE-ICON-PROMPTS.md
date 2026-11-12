# Daily Challenge page — 3D icon prompts

Ye prompts [daily-challenge/page.tsx](../../../src/app/student/math-arena/daily-challenge/page.tsx) ke
naye streak/stats row aur "Last 14 days" history strip ke liye hain. Page ka hero icon
(`daily-challenge.png`) aur 3 stat tiles already artwork use karte hain (`progress-stat-streak.png`,
`progress-stat-points.png`, `progress-stat-accuracy.png`, reused from the Progress page) — unhe
touch nahi karna.

History strip ke din-wise circles (correct/wrong/pending) jaan-bujh kar lucide hi rahenge
(`CheckCircle2`/`XCircle`/`Circle`) kyunki wo per-day state ke hisaab se color badalte hain — ek
static PNG wo nahi kar sakta (same reason Mock Test/Practice ke chhote dynamic badges bhi lucide
hain). "Share result" button bhi lucide (`Share2`) hi rahega, same wajah se — ek action button hai.

Sirf 2 naye icon chahiye: **countdown stat tile** aur **history strip ka header icon**.

Har prompt ko GPT/Astra me **alag-alag, ek-ek karke** paste karna — ek baar me ek hi icon
generate karna taaki style consistent rahe.

---

## Shared style brief (sabhi prompts me ye common hai — same as the rest of Math Arena)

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

## 1. Next challenge countdown

Replaces: `Clock3` icon in the "Next challenge" stat tile (stat row, before today's attempt)

File: `daily-challenge-countdown.png` · Accent: `#4F46E5` (indigo, Math Arena's primary brand color)

```
3D clay-style icon of a small rounded alarm-clock with a glossy indigo
(#4F46E5) face and two tiny chunky bell-bumps on top, clock hands
pointing to a near-midnight position, a thin glossy highlight arc across
the face, a tiny sparkle accent shape floating top-right. Glossy soft
plastic material, slight isometric tilt, soft shadow underneath. Pure
transparent background, centered, 1024x1024, no outlines, no flat
vector look — chunky soft 3D render like Fluent 3D emoji style.
```

---

## 2. History strip header

Replaces: nothing (new element) — small header icon beside "Last 14 days" above the day-by-day strip

File: `daily-challenge-history.png` · Accent: `#4F46E5` (indigo, Math Arena's primary brand color)

```
3D clay-style icon of a small rounded desk calendar, glossy indigo
(#4F46E5) top band with two tiny ring-binder studs, a few short
horizontal date-grid lines on the lighter page below, one tiny square
on the grid glowing/highlighted like today's date, a tiny sparkle
accent shape floating top-right. Glossy soft plastic material, slight
isometric tilt, soft shadow underneath. Pure transparent background,
centered, 1024x1024, no outlines, no flat vector look — chunky soft 3D
render like Fluent 3D emoji style.
```

---

## Generate hone ke baad

Har PNG ko yahin is folder me save karna, exact filename ke saath:

```
worksheet/frontend/public/math-arena/icons/daily-challenge-countdown.png
worksheet/frontend/public/math-arena/icons/daily-challenge-history.png
```

Code already `<img src="/math-arena/icons/daily-challenge-countdown.png">` aur
`<img src="/math-arena/icons/daily-challenge-history.png">` use kar raha hai — bas PNG is folder
me daal dena, kahin aur kuch badalne ki zaroorat nahi.
