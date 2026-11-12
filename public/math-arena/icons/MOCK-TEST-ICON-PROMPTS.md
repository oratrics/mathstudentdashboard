# Mock Test page — 3D icon prompts

Ye prompts [mock-test/page.tsx](../../../src/app/student/math-arena/mock-test/page.tsx) ke naye
grade-wise setup screen aur "Your past tests" history strip ke liye hain. Page ka hero icon
(`mock-test.png`) aur result screen ke 3 stat tiles already artwork use karte hain
(`mistake-stat-total.png` etc, reused from Mistake Notebook) — unhe touch nahi karna.

Sirf 4 generic lucide icon abhi static colored badge me baithe hain, baaki sab (answering
screen ka countdown Timer, setup preview panel ka Timer, topic/module list ke subject icon)
jaan-bujh kar lucide hi rehte hain kyunki wo state/subject ke hisaab se color badalte hain —
ek static PNG wo nahi kar sakta (same reason Practice page ke chhote topic-badge icons bhi
lucide hain).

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

## 1. Weak-areas explainer

Replaces: `Sparkles` icon in the "Built from your weak areas" card (setup screen, weak-areas mode)

File: `mock-test-weak-areas.png` · Accent: `#4F46E5` (indigo, matches the card's `bg-indigo-50 text-indigo-600`)

```
3D clay-style icon of a small rounded magnifying glass in glossy indigo
(#4F46E5) hovering over a tiny stack of rounded question-mark tiles, one
tile glowing/highlighted like a weak spot just found, a tiny sparkle
accent shape floating top-right. Glossy soft plastic material, slight
isometric tilt, soft shadow underneath. Pure transparent background,
centered, 1024x1024, no outlines, no flat vector look — chunky soft 3D
render like Fluent 3D emoji style.
```

---

## 2. Tests taken

Replaces: `ListChecks` icon in the history stat strip ("Your past tests")

File: `mock-test-stat-tests.png` · Accent: `#4F46E5` (indigo, matches the stat card's `bg-indigo-50 text-indigo-600`)

```
3D clay-style icon of a small rounded clipboard with a glossy indigo
(#4F46E5) cover, three short horizontal checklist lines on the page
each with a tiny checkmark beside it, a tiny sparkle accent shape
floating top-right. Glossy soft plastic material, slight isometric
tilt, soft shadow underneath. Pure transparent background, centered,
1024x1024, no outlines, no flat vector look — chunky soft 3D render
like Fluent 3D emoji style.
```

---

## 3. Average score

Replaces: `TrendingUp` icon in the history stat strip ("Your past tests")

File: `mock-test-stat-average.png` · Accent: `#D97706` (amber, matches the stat card's `bg-amber-50 text-amber-600`)

```
3D clay-style icon of a small chunky rounded line-chart made of three
glossy amber (#D97706) bars stepping upward, with a thin arrow/ribbon
trending up and to the right across their tops, a tiny sparkle accent
shape floating top-right. Glossy soft plastic material, slight
isometric tilt, soft shadow underneath. Pure transparent background,
centered, 1024x1024, no outlines, no flat vector look — chunky soft 3D
render like Fluent 3D emoji style.
```

---

## 4. Best score

Replaces: `Trophy` icon in the history stat strip ("Your past tests")

File: `mock-test-stat-best.png` · Accent: `#10B981` (emerald, matches the stat card's `bg-emerald-50 text-emerald-600`)

```
3D clay-style icon of a small rounded trophy cup, glossy emerald-green
(#10B981) body with a soft lighter-mint highlight band, two small
chunky handles on the sides, sitting on a short rounded gold
(#D4AF37) base, a tiny star accent shape floating top-right. Glossy
soft plastic material, slight isometric tilt, soft shadow underneath.
Pure transparent background, centered, 1024x1024, no outlines, no flat
vector look — chunky soft 3D render like Fluent 3D emoji style.
```

---

## Generate hone ke baad

Har PNG ko yahin is folder me save karna, exact filename ke saath:

```
worksheet/frontend/public/math-arena/icons/mock-test-weak-areas.png
worksheet/frontend/public/math-arena/icons/mock-test-stat-tests.png
worksheet/frontend/public/math-arena/icons/mock-test-stat-average.png
worksheet/frontend/public/math-arena/icons/mock-test-stat-best.png
```

Uske baad in 4 jagah ke lucide icons (`Sparkles`, `ListChecks`, `TrendingUp`, `Trophy`) ki
jagah `<img src="/math-arena/icons/mock-test-*.png">` use karna hai — ye code change main kar
dunga jab images aa jayengi.
