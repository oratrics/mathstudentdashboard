# Math Arena — AMC & Olympiad / IMO & Kangaroo 3D Icon Prompts

Ye prompts [page.tsx](../../../src/app/student/math-arena/page.tsx) ke `PRIMARY_ROOMS` section ke 2 naye cards ke liye hain
(`amc-olympiad.png`, `imo-kangaroo.png`), same 3D clay/glossy-plastic style jo baaki sab icons
(`mock-test.png`, `question-bank.png`, etc.) me use hua hai — bas inki accent color inke apne
page theme se match karti hai (AMC & Olympiad = navy + gold, IMO & Kangaroo = teal + orange).

Har prompt ko GPT/Astra me **alag-alag, ek-ek karke** paste karna — ek baar me ek hi icon
generate karna taaki style consistent rahe.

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

## 1. AMC & Olympiad

File: `amc-olympiad.png` · Accent: navy `#0B1F4D` + gold `#D4AF37`

```
3D clay-style icon of a rounded gold (#D4AF37) trophy cup sitting on a
small deep-navy (#0B1F4D) podium block, trophy has a glossy shine
highlight on its left side, a tiny gold star or sparkle accent shape
floating top-right. Slight isometric tilt, glossy soft plastic
material, soft shadow underneath. Pure transparent background,
centered, 1024x1024, no outlines, no flat vector look — chunky soft 3D
render like Fluent 3D emoji style.
```

---

## 2. IMO & Kangaroo

File: `imo-kangaroo.png` · Accent: teal `#0F766E` + orange `#EA580C`

```
3D clay-style icon of a small rounded teal (#0F766E) globe with soft
orange (#EA580C) continent shapes on it, a tiny orange medal/ribbon
accent shape floating top-right next to the globe. Slight isometric
tilt, glossy soft plastic material with a specular highlight top-left,
soft shadow underneath. Pure transparent background, centered,
1024x1024, no outlines, no flat vector look — chunky soft 3D render
like Fluent 3D emoji style.
```

---

## Generate hone ke baad

Dono PNG ko yahin is folder me save karna, exact filename ke saath:

```
worksheet/frontend/public/math-arena/icons/amc-olympiad.png
worksheet/frontend/public/math-arena/icons/imo-kangaroo.png
```

`page.tsx` ke `PRIMARY_ROOMS` me ye dono card already `artwork` path se wire ho chuke hain — bas
PNG files is folder me daalni hain, koi code change nahi lagega.
