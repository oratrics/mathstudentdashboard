# Math Arena — "More tools" 3D Icon Prompts

Ye prompts [page.tsx](../../../src/app/student/math-arena/page.tsx) ke `MORE_ROOMS` section ke liye hain — abhi wahan lucide placeholder icons (Layers, CalendarCheck2, GitBranch, Swords, PenTool, BookMarked, MessagesSquare) lage hain, unki jagah top wale `PRIMARY_ROOMS` jaisa 3D artwork chahiye (jaise `doubt-solver.png`, `practice.png`, `mock-test.png`, `mistake-notebook.png`, `question-bank.png`).

Har prompt ko GPT/Astra me **alag-alag, ek-ek karke** paste karna — ek baar me ek hi icon generate karna taaki style consistent rahe. Har prompt apne-aap me complete hai (style brief repeat hota hai) kyunki alag-alag generations independent hote hain.

---

## Shared style brief (sabhi prompts me ye common hai)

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

## 1. Flashcards
File: `flashcards.png` · Accent: `#0D9488` (teal)

```
3D clay-style icon of a small stack of rounded-corner flashcards,
fanned out slightly, top card teal (#0D9488) with a thin white
horizontal line (like text) on it, cards underneath in lighter mint
and white. Slight isometric tilt. Soft glossy plastic material, soft
shadow underneath, small teal sparkle accent shape floating top-right.
Pure transparent background, centered, 1024x1024, no outlines, no flat
vector look — chunky soft 3D render like Fluent 3D emoji style.
```

---

## 2. Daily Challenge
File: `daily-challenge.png` · Accent: `#C026D3` (fuchsia)

```
3D clay-style icon of a rounded desk calendar page with a bold
fuchsia (#C026D3) checkmark badge on it, a small flame or star accent
shape floating top-right in orange/fuchsia to suggest a daily streak.
Glossy soft plastic material, slight isometric tilt, soft shadow
underneath. Pure transparent background, centered, 1024x1024, no
outlines, no flat vector look — chunky soft 3D render like Fluent 3D
emoji style.
```

---

## 3. Goals & Skill Tree
File: `goals.png` · Accent: `#7C3AED` (violet)

```
3D clay-style icon of a small branching tree / flowchart made of
rounded violet (#7C3AED) nodes connected by soft tube-like branches,
one node at the top glowing/highlighted like an unlocked goal, a tiny
sparkle accent shape floating top-right. Glossy soft plastic material,
slight isometric tilt, soft shadow underneath. Pure transparent
background, centered, 1024x1024, no outlines, no flat vector look —
chunky soft 3D render like Fluent 3D emoji style.
```

---

## 4. AI Duel
File: `duel.png` · Accent: `#DC2626` (red)

```
3D clay-style icon of two crossed rounded toy-like swords forming an X,
red (#DC2626) and silver/white handles, glossy plastic material, a
small spark/impact accent shape floating top-right where the blades
cross. Slight isometric tilt, soft shadow underneath. Pure transparent
background, centered, 1024x1024, no outlines, no flat vector look —
chunky soft 3D render like Fluent 3D emoji style.
```

---

## 5. Notebook
File: `notebook.png` · Accent: `#0F766E` (dark teal)

```
3D clay-style icon of a rounded spiral notebook (teal #0F766E cover)
lying open-ish with a stylus/pen resting diagonally across it, a small
scribble or doodle line on the page. Small accent shine shape floating
top-right. Glossy soft plastic material, slight isometric tilt, soft
shadow underneath. Pure transparent background, centered, 1024x1024,
no outlines, no flat vector look — chunky soft 3D render like Fluent
3D emoji style.
```

---

## 6. Worksheets
File: `worksheets.png` · Accent: `#334155` (slate)

```
3D clay-style icon of a small stack of rounded-corner worksheet papers
with a slate-gray (#334155) bookmark ribbon tucked on top, faint
horizontal lines on the top page suggesting text, a small sparkle
accent shape floating top-right. Glossy soft plastic material, slight
isometric tilt, soft shadow underneath. Pure transparent background,
centered, 1024x1024, no outlines, no flat vector look — chunky soft 3D
render like Fluent 3D emoji style.
```

---

## 7. Community
File: `community.png` · Accent: `#9333EA` (purple)

```
3D clay-style icon of two overlapping rounded speech-bubble chat icons
in purple (#9333EA) and soft lavender, each with a few small horizontal
line "text" marks inside, a tiny sparkle accent shape floating
top-right. Glossy soft plastic material, slight isometric tilt, soft
shadow underneath. Pure transparent background, centered, 1024x1024,
no outlines, no flat vector look — chunky soft 3D render like Fluent
3D emoji style.
```

---

## Generate hone ke baad

Har PNG ko yahin is folder me save karna, exact filename ke saath (upar "File:" wale naam):

```
worksheet/frontend/public/math-arena/icons/flashcards.png
worksheet/frontend/public/math-arena/icons/daily-challenge.png
worksheet/frontend/public/math-arena/icons/goals.png
worksheet/frontend/public/math-arena/icons/duel.png
worksheet/frontend/public/math-arena/icons/notebook.png
worksheet/frontend/public/math-arena/icons/worksheets.png
worksheet/frontend/public/math-arena/icons/community.png
```

Uske baad [page.tsx](../../../src/app/student/math-arena/page.tsx) ke `MORE_ROOMS` section me placeholder `<Icon>` ki jagah `<img src={room.artwork}>` use karna hai (jaise `PRIMARY_ROOMS` wale card me already hai) — ye code change main kar dunga jab images aa jayengi.
