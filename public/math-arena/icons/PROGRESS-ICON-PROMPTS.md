# Progress page — 3D icon prompts (all 13)

Ye prompts [progress/page.tsx](../../../src/app/student/math-arena/progress/page.tsx) ke **har
jagah** ke liye hain jahan abhi temporary lucide icon laga hai — hero banner, 4 stat tiles
(streak/longest streak/points/accuracy), aur Badges grid ke 7 badge types + 1 locked state.
Code already `<img src="/math-arena/icons/...">` use karne ke liye wire ho gaya hai — sirf ye 13
PNG is folder me daalne hain, baaki sab apne aap kaam karega.

[progress/ProgressReportSection.tsx](../../../src/app/student/math-arena/progress/ProgressReportSection.tsx)
(the "My Report" print/PDF card) ko **koi naya icon nahi chahiye** — uske saare 4 stat tiles
(streak/longest streak/points/correct) in hi 13 me se `progress-stat-*.png` reuse karte hain,
double use — "Correct" tile `progress-stat-accuracy.png` (bullseye) reuse karta hai.

Har prompt ko GPT/Astra me **alag-alag, ek-ek karke** paste karna — ek baar me ek hi icon
generate karna taaki style consistent rahe.

---

## Shared style brief (sabhi 13 icons me ye common hai — same as the rest of Math Arena)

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

## 1. Hero banner

Replaces: `Trophy` icon in the hero banner (top of page)

File: `progress.png` · Accent: `#F59E0B` (amber/gold)

```
3D clay-style icon of a small rounded trophy cup, glossy amber/gold
(#F59E0B) body with a soft lighter-gold highlight band, two small
chunky handles on the sides, sitting on a short rounded navy
(#01196F) base. A tiny upward-trending line-chart sliver or a small
star accent shape floating top-right to suggest growth. Glossy soft
plastic material, slight isometric tilt, soft shadow underneath. Pure
transparent background, centered, 1024x1024, no outlines, no flat
vector look — chunky soft 3D render like Fluent 3D emoji style.
```

---

## 2. Current streak

Replaces: `Flame` icon in the stat strip (`text-orange-500 bg-orange-50`)

File: `progress-stat-streak.png` · Accent: `#F97316` (orange)

```
3D clay-style icon of a small chunky rounded flame, glossy orange
(#F97316) body with a soft lighter-yellow inner-flame highlight, sitting
on a tiny rounded calendar-day tile base, a tiny spark accent shape
floating top-right. Glossy soft plastic material, slight isometric
tilt, soft shadow underneath. Pure transparent background, centered,
1024x1024, no outlines, no flat vector look — chunky soft 3D render
like Fluent 3D emoji style.
```

---

## 3. Longest streak

Replaces: `TrendingUp` icon in the stat strip (`text-rose-500 bg-rose-50`)

File: `progress-stat-longest.png` · Accent: `#F43F5E` (rose)

```
3D clay-style icon of a small chunky flame identical in shape to a
regular flame icon but glossy rose-pink (#F43F5E), wearing a tiny
rounded gold crown/medal perched on top to signal "best/longest", a
tiny sparkle accent shape floating top-right. Glossy soft plastic
material, slight isometric tilt, soft shadow underneath. Pure
transparent background, centered, 1024x1024, no outlines, no flat
vector look — chunky soft 3D render like Fluent 3D emoji style.
```

---

## 4. Points

Replaces: `Coins` icon in the stat strip (`text-amber-500 bg-amber-50`)

File: `progress-stat-points.png` · Accent: `#F59E0B` (amber)

```
3D clay-style icon of a small chunky stack of three rounded glossy
amber/gold (#F59E0B) coins, each with a soft embossed star on its
face, slightly offset/leaning stack, a tiny sparkle accent shape
floating top-right. Glossy soft plastic material, slight isometric
tilt, soft shadow underneath. Pure transparent background, centered,
1024x1024, no outlines, no flat vector look — chunky soft 3D render
like Fluent 3D emoji style.
```

---

## 5. Accuracy

Replaces: `Target` icon in the stat strip (`text-emerald-500 bg-emerald-50`)

File: `progress-stat-accuracy.png` · Accent: `#10B981` (emerald)

```
3D clay-style icon of a chunky rounded archery-target/dartboard disc
in glossy emerald-green (#10B981) and cream rings with a small dart
stuck right in the center bullseye, a tiny sparkle/motion accent shape
floating top-right. Glossy soft plastic material, slight isometric
tilt, soft shadow underneath. Pure transparent background, centered,
1024x1024, no outlines, no flat vector look — chunky soft 3D render
like Fluent 3D emoji style.
```

---

## 6. Badge — First Steps

Replaces: `Award` icon for the earned `first_steps` badge ("Answered your first question")

File: `progress-badge-first-steps.png` · Accent: `#6366F1` (indigo)

```
3D clay-style icon of a small chunky rounded ribbon-medal badge in
glossy indigo (#6366F1) with a tiny rounded footprint/shoe-print shape
embossed on its face, a short two-tail ribbon hanging below in a
lighter indigo shade, a tiny sparkle accent shape floating top-right.
Glossy soft plastic material, slight isometric tilt, soft shadow
underneath. Pure transparent background, centered, 1024x1024, no
outlines, no flat vector look — chunky soft 3D render like Fluent 3D
emoji style.
```

---

## 7. Badge — 3-Day Streak

Replaces: `Award` icon for the earned `streak_3` badge ("Practiced 3 days in a row")

File: `progress-badge-streak-3.png` · Accent: `#F97316` (orange)

```
3D clay-style icon of a small chunky rounded ribbon-medal badge in
glossy orange (#F97316) with a tiny glossy flame shape embossed on its
face and a small "3" numeral beside it, a short two-tail ribbon
hanging below in a lighter orange shade, a tiny spark accent shape
floating top-right. Glossy soft plastic material, slight isometric
tilt, soft shadow underneath. Pure transparent background, centered,
1024x1024, no outlines, no flat vector look — chunky soft 3D render
like Fluent 3D emoji style.
```

---

## 8. Badge — Week Warrior

Replaces: `Award` icon for the earned `streak_7` badge ("Practiced 7 days in a row")

File: `progress-badge-streak-7.png` · Accent: `#EF4444` (red)

```
3D clay-style icon of a small chunky rounded shield badge in glossy
red (#EF4444) with a tiny glossy flame shape embossed on its face and
a small "7" numeral beside it, a tiny gold star accent shape floating
top-right. Glossy soft plastic material, slight isometric tilt, soft
shadow underneath. Pure transparent background, centered, 1024x1024,
no outlines, no flat vector look — chunky soft 3D render like Fluent
3D emoji style.
```

---

## 9. Badge — Half Century

Replaces: `Award` icon for the earned `correct_50` badge ("50 correct answers")

File: `progress-badge-correct-50.png` · Accent: `#10B981` (emerald)

```
3D clay-style icon of a small chunky rounded ribbon-medal badge in
glossy emerald-green (#10B981) with a small "50" numeral embossed on
its face and a tiny checkmark beside it, a short two-tail ribbon
hanging below in a lighter mint shade, a tiny sparkle accent shape
floating top-right. Glossy soft plastic material, slight isometric
tilt, soft shadow underneath. Pure transparent background, centered,
1024x1024, no outlines, no flat vector look — chunky soft 3D render
like Fluent 3D emoji style.
```

---

## 10. Badge — Centurion

Replaces: `Award` icon for the earned `correct_100` badge ("100 correct answers")

File: `progress-badge-correct-100.png` · Accent: `#D4AF37` (gold)

```
3D clay-style icon of a small chunky rounded ribbon-medal badge in
glossy gold (#D4AF37) with a small "100" numeral embossed on its face
and two tiny laurel-leaf shapes curving around the edge, a short
two-tail ribbon hanging below in a lighter gold shade, a tiny sparkle
accent shape floating top-right. Glossy soft plastic material, slight
isometric tilt, soft shadow underneath. Pure transparent background,
centered, 1024x1024, no outlines, no flat vector look — chunky soft 3D
render like Fluent 3D emoji style.
```

---

## 11. Badge — Point Collector

Replaces: `Award` icon for the earned `points_100` badge ("Earned 100 points")

File: `progress-badge-points-100.png` · Accent: `#F59E0B` (amber)

```
3D clay-style icon of a small chunky rounded ribbon-medal badge in
glossy amber (#F59E0B) with two tiny embossed coin shapes stacked on
its face, a short two-tail ribbon hanging below in a lighter gold
shade, a tiny sparkle accent shape floating top-right. Glossy soft
plastic material, slight isometric tilt, soft shadow underneath. Pure
transparent background, centered, 1024x1024, no outlines, no flat
vector look — chunky soft 3D render like Fluent 3D emoji style.
```

---

## 12. Badge — Point Master

Replaces: `Award` icon for the earned `points_500` badge ("Earned 500 points")

File: `progress-badge-points-500.png` · Accent: `#D4AF37` (gold)

```
3D clay-style icon of a small chunky rounded treasure-chest shape in
glossy gold (#D4AF37) with the lid slightly open and a few coins
peeking out and spilling over the front lip, a tiny sparkle/shine
accent shape floating top-right. Glossy soft plastic material, slight
isometric tilt, soft shadow underneath. Pure transparent background,
centered, 1024x1024, no outlines, no flat vector look — chunky soft 3D
render like Fluent 3D emoji style.
```

---

## 13. Badge — Locked (generic, reused for every not-yet-earned badge)

Replaces: `Lock` icon shown on any badge where `earned` is false, regardless of badge type

File: `progress-badge-locked.png` · Accent: `#9CA3AF` (neutral gray)

```
3D clay-style icon of a small chunky rounded ribbon-medal badge in
matte dusty gray (#9CA3AF) with a small glossy darker-gray padlock
shape embossed on its face, no ribbon tails (plain flat bottom edge to
read as "inactive"), no sparkle accent (kept deliberately plain/dim
compared to the earned badges). Glossy soft plastic material, slight
isometric tilt, soft shadow underneath. Pure transparent background,
centered, 1024x1024, no outlines, no flat vector look — chunky soft 3D
render like Fluent 3D emoji style.
```

---

## Generate hone ke baad

Har PNG ko yahin is folder me save karna, exact filename ke saath:

```
worksheet/frontend/public/math-arena/icons/progress.png
worksheet/frontend/public/math-arena/icons/progress-stat-streak.png
worksheet/frontend/public/math-arena/icons/progress-stat-longest.png
worksheet/frontend/public/math-arena/icons/progress-stat-points.png
worksheet/frontend/public/math-arena/icons/progress-stat-accuracy.png
worksheet/frontend/public/math-arena/icons/progress-badge-first-steps.png
worksheet/frontend/public/math-arena/icons/progress-badge-streak-3.png
worksheet/frontend/public/math-arena/icons/progress-badge-streak-7.png
worksheet/frontend/public/math-arena/icons/progress-badge-correct-50.png
worksheet/frontend/public/math-arena/icons/progress-badge-correct-100.png
worksheet/frontend/public/math-arena/icons/progress-badge-points-100.png
worksheet/frontend/public/math-arena/icons/progress-badge-points-500.png
worksheet/frontend/public/math-arena/icons/progress-badge-locked.png
```

Code side already done — [progress/page.tsx](../../../src/app/student/math-arena/progress/page.tsx)
and [ProgressReportSection.tsx](../../../src/app/student/math-arena/progress/ProgressReportSection.tsx)
`<img>` tags se seedha ye filenames point kar rahe hain, koi further code change nahi chahiye.
Jo badge PNG abhi missing rahega uske liye page automatically plain lucide `Award` icon dikha
dega (fallback already wired), broken-image icon kabhi nahi dikhega.
