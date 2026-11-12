# Practice page — subject-category 3D icon prompts

Ye prompts [practice/page.tsx](../../../src/app/student/math-arena/practice/page.tsx) ke naye grade-wise topic picker ke liye hain. Har grade (1 se 9&10 tak) ke apne-apne topic naam hain (jaise "Geometry and Circles", "Number System", "Ratio and Proportions"...), lekin wo sab 7 hi broad subject-families me group hote hain — isliye sirf 7 icons chahiye, grade ya topic ke hisaab se alag-alag nahi. Jo bhi topic jis family se match karta hai, wahi icon preview panel me dikhega (right side, bada artwork — list ke chhote badge abhi lucide icon se chal rahe hain, unhe badalne ki zaroorat nahi).

Har prompt ko GPT/Astra me **alag-alag, ek-ek karke** paste karna — ek baar me ek hi icon generate karna taaki style consistent rahe.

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

## 1. Numbers & Operations
File: `practice-numbers.png` · Accent: `#238747` (green) · Covers: Number and Operations in Base Ten, Number Sense & Numeration, Addition & Subtraction, Multiplication & Division, Number System, etc.

```
3D clay-style icon of a set of three chunky rounded number blocks
("1", "2", "3") in different shades of green (#238747 and lighter
mint), stacked slightly offset like toy blocks, a tiny green sparkle
accent shape floating top-right. Glossy soft plastic material, slight
isometric tilt, soft shadow underneath. Pure transparent background,
centered, 1024x1024, no outlines, no flat vector look — chunky soft 3D
render like Fluent 3D emoji style.
```

---

## 2. Fractions & Decimals
File: `practice-fractions.png` · Accent: `#7C3AED` (violet) · Covers: Fractions and Decimals, Rational and Irrational Numbers, etc.

```
3D clay-style icon of a chunky rounded pie-chart / circle split into
three glossy violet (#7C3AED) and lavender wedge slices, one slice
slightly pulled out like a fraction pie, a tiny sparkle accent shape
floating top-right. Glossy soft plastic material, slight isometric
tilt, soft shadow underneath. Pure transparent background, centered,
1024x1024, no outlines, no flat vector look — chunky soft 3D render
like Fluent 3D emoji style.
```

---

## 3. Algebra & Patterns
File: `practice-algebra.png` · Accent: `#EA580C` (orange) · Covers: Algebra and Patterns, Expressions and Equations, Ratios and Proportions, Polynomials, Factorization, Exponents, Functions, etc.

```
3D clay-style icon of a chunky rounded orange (#EA580C) "X" variable
tile next to a smaller "=" tile, both glossy toy-block style, a tiny
sparkle accent shape floating top-right. Glossy soft plastic material,
slight isometric tilt, soft shadow underneath. Pure transparent
background, centered, 1024x1024, no outlines, no flat vector look —
chunky soft 3D render like Fluent 3D emoji style.
```

---

## 4. Geometry
File: `practice-geometry.png` · Accent: `#0F766E` (teal) · Covers: Geometry, Triangles, Angles and Polygons, Co-ordinate Plane, Geometry and Circles, etc.

```
3D clay-style icon of a cluster of chunky rounded geometric shapes —
a teal (#0F766E) triangle, a mint circle, and a small square — leaning
together like toy blocks, a tiny sparkle accent shape floating
top-right. Glossy soft plastic material, slight isometric tilt, soft
shadow underneath. Pure transparent background, centered, 1024x1024,
no outlines, no flat vector look — chunky soft 3D render like Fluent
3D emoji style.
```

---

## 5. Measurement
File: `practice-measurement.png` · Accent: `#2563EB` (blue) · Covers: Measurement(s) across every grade.

```
3D clay-style icon of a chunky rounded blue (#2563EB) ruler with
glossy white tick marks, bent slightly at an angle like a toy, a tiny
sparkle accent shape floating top-right. Glossy soft plastic material,
slight isometric tilt, soft shadow underneath. Pure transparent
background, centered, 1024x1024, no outlines, no flat vector look —
chunky soft 3D render like Fluent 3D emoji style.
```

---

## 6. Data & Statistics
File: `practice-data.png` · Accent: `#D97706` (amber) · Covers: Data Handling, Data and Statistics, Statistics and Probability, Data and Graphs, etc.

```
3D clay-style icon of three chunky rounded bar-chart columns of
different heights in amber (#D97706) and light gold, glossy toy-block
style, a tiny sparkle accent shape floating top-right. Glossy soft
plastic material, slight isometric tilt, soft shadow underneath. Pure
transparent background, centered, 1024x1024, no outlines, no flat
vector look — chunky soft 3D render like Fluent 3D emoji style.
```

---

## 7. Probability
File: `practice-probability.png` · Accent: `#DC2626` (red) · Covers: Probability, Probability & Chance, etc.

```
3D clay-style icon of two chunky rounded dice, one red (#DC2626) and
one white with red pips, tumbling slightly at an angle like they were
just rolled, a tiny sparkle/motion accent shape floating top-right.
Glossy soft plastic material, slight isometric tilt, soft shadow
underneath. Pure transparent background, centered, 1024x1024, no
outlines, no flat vector look — chunky soft 3D render like Fluent 3D
emoji style.
```

---

## Generate hone ke baad

Har PNG ko yahin is folder me save karna, exact filename ke saath:

```
worksheet/frontend/public/math-arena/icons/practice-numbers.png
worksheet/frontend/public/math-arena/icons/practice-fractions.png
worksheet/frontend/public/math-arena/icons/practice-algebra.png
worksheet/frontend/public/math-arena/icons/practice-geometry.png
worksheet/frontend/public/math-arena/icons/practice-measurement.png
worksheet/frontend/public/math-arena/icons/practice-data.png
worksheet/frontend/public/math-arena/icons/practice-probability.png
```

Code already wired to use these exact paths — jab tak PNG nahi hai tab tak preview panel bas artwork khali chhod deta hai (chhota list-badge icon abhi ke liye theme-matching lucide icon se chal raha hai, wo bhi fine dikhta hai), koi broken-image glyph nahi dikhega. PNG drop karte hi preview panel turant artwork dikhayega, koi aur code change nahi lagega.
