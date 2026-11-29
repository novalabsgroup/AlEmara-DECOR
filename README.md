# AlEmara Decor: الموقع الرسمي

موقع ثابت (Static) سريع جداً مبني بـ **Astro** + **GSAP / Lenis** (الحركة والتمرير الناعم)، مع مشاهد متحركة من لقطات عالية الدقة وشعار ثلاثي الأبعاد مصمَّم في **Blender**.
اللغات: العربية (`/ar/`) · التركية (`/tr/`) · الإنجليزية (`/en/`) · الفرنسية (`/fr/`).
الصفحة الرئيسية `/` توجّه الزائر تلقائياً إلى لغة متصفحه.

## التشغيل

```powershell
npm install
npm run dev      # معاينة محلية على http://localhost:4321
npm run build    # بناء نسخة النشر في مجلد dist/
npm run preview  # معاينة نسخة النشر
```

## ما يجب تعديله قبل النشر

| الملف | المحتوى |
|---|---|
| `src/config/site.ts` | رقم واتساب، الهاتف، البريد، العنوان، روابط إنستغرام وفيسبوك |
| `astro.config.mjs` | `site`: الدومين الحقيقي للموقع |
| `src/i18n/ui.ts` | كل نصوص الموقع باللغات الأربع |
| `src/assets/img/` | الصور (استبدلها بصور مشاريعكم الحقيقية بنفس الأسماء) |
| `assets-src/seq/` + `scripts/process-seq.mjs` | لقطات المشاهد المتحركة (الواجهة + قبل/بعد). بعد تبديل اللقطات شغّل `node scripts/process-seq.mjs` |

## المشاهد المتحركة (بدون فيديو)

- **الواجهة:** 48 لقطة مستخرجة من حركة إضاءة مولَّدة بدقة 4K (ونسخة عمودية للهاتف)،
  `node scripts/process-video-frames.mjs <video> hero d 48 "1280,1920,2560" 72`
- **قبل وبعد:** 5 مراحل ثابتة بدقة 2K من نفس زاوية الكاميرا (`node scripts/process-seq.mjs`).

المتصفح يرسم اللقطات على `canvas` ويمزج بين كل لقطتين متجاورتين لحظياً أثناء التمرير
(`src/scripts/sequence.ts`)، ويحمّل اللقطات بترتيب ذكي (كل ثامنة أولاً ثم ما بينها)
والمقاس المناسب لكل جهاز فقط.

## النشر

مجلد `dist/` يُرفع كما هو إلى أي استضافة ثابتة: Netlify، Vercel، Cloudflare Pages، أو أي استضافة عادية.

## الشعار (نسخة طبق الأصل)

ملفات الشعار في `public/brand/` مبنية من الصورة الأصلية `assets-src/logo-original.png`:
الحواف متتبَّعة كمنحنيات (حادة بأي مقاس) والألوان مأخوذة من بكسلات الأصل نفسها.

```powershell
python -I scripts/trace_logo.py
node scripts/render_logo_masks.mjs
node scripts/tagline.mjs 500
python -I scripts/build_logo.py
```

## الشعار ثلاثي الأبعاد (Blender)

`scripts/blender/logo3d.py` يبني الشعار في Blender من نفس المنحنيات الدقيقة (مجسّم بحواف مشطوفة
وخامة لامعة بألوان الشعار)، ويصوّر 72 لقطة لتركيب الشعار بمحرك Cycles، تُعرض في قسم "كيف نعمل".

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P scripts/blender/logo3d.py -- 72 1000 80
node scripts/process-logo3d.mjs
```

## البنية

- `src/pages/[lang]/index.astro`: الصفحة لكل لغة
- `src/components/`: أقسام الصفحة (Hero، الخدمات، التحوّل، الأعمال، طريقة العمل، لماذا نحن، التواصل)
- `src/scripts/sequence.ts`: محرك المشاهد المتحركة (الواجهة، قبل/بعد، الشعار ثلاثي الأبعاد)
- `src/scripts/motion.ts`: كل الحركات المرتبطة بالتمرير
- `scripts/process-assets.mjs`: يعالج الشعار والصور من `assets-src/` (`node scripts/process-assets.mjs`)

كل الحركات تتوقف تلقائياً لمن يفعّل خيار "تقليل الحركة" في جهازه.
