# Doubt Solver — personality-tutor 3D icon prompts

Ye prompts [doubt-solver/page.tsx](../../../src/app/student/math-arena/doubt-solver/page.tsx) ke personality selector (Simple / Strict / Fun) ke liye hain — abhi wahan emoji (🙂🧐🎉) lage hain, unki jagah dashboard jaisa 3D artwork chahiye, taaki `doubt-solver.png` ke saath visually match ho.

Har prompt ko GPT/Astra me **alag-alag, ek-ek karke** paste karna — ek baar me ek hi icon generate karna taaki style consistent rahe.

---

## Shared style brief (sabhi prompts me ye common hai — same as the dashboard's "More tools" icons)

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

## 1. Simple tutor
File: `tutor-simple.png` · Accent: `#6D4FD6` (indigo/violet, matches Doubt Solver's own accent)

```
3D clay-style icon of a small round friendly mascot blob face, calm
closed-eye smile, soft indigo/violet (#6D4FD6) body, a tiny glowing
lightbulb accent shape floating top-right to suggest "easy to
understand". Glossy soft plastic material, slight isometric tilt, soft
shadow underneath. Pure transparent background, centered, 1024x1024,
no outlines, no flat vector look — chunky soft 3D render like Fluent 3D
emoji style.
```

---

## 2. Strict tutor
File: `tutor-strict.png` · Accent: `#01196F` (navy, matches the hero banner)

```
3D clay-style icon of a small round friendly mascot blob face wearing
tiny rounded rectangular glasses, a focused flat-brow expression, navy
blue (#01196F) body, a tiny checkmark or ruler accent shape floating
top-right to suggest precision. Glossy soft plastic material, slight
isometric tilt, soft shadow underneath. Pure transparent background,
centered, 1024x1024, no outlines, no flat vector look — chunky soft 3D
render like Fluent 3D emoji style.
```

---

## 3. Fun tutor
File: `tutor-fun.png` · Accent: `#C026D3` (fuchsia, matches Daily Challenge)

```
3D clay-style icon of a small round friendly mascot blob face with a
big open grin, wearing a tiny party hat, bright fuchsia/pink (#C026D3)
body, one or two small confetti-piece accent shapes floating top-right.
Glossy soft plastic material, slight isometric tilt, soft shadow
underneath. Pure transparent background, centered, 1024x1024, no
outlines, no flat vector look — chunky soft 3D render like Fluent 3D
emoji style.
```

---

## Generate hone ke baad

Har PNG ko yahin is folder me save karna, exact filename ke saath (upar "File:" wale naam):

```
worksheet/frontend/public/math-arena/icons/tutor-simple.png
worksheet/frontend/public/math-arena/icons/tutor-strict.png
worksheet/frontend/public/math-arena/icons/tutor-fun.png
```

Code already wired to use these paths — bas PNG drop karne se personality selector turant 3D icons dikhayega, koi aur change nahi lagega.
