// THE APP. Everything a request changes is here: name, look, what is saved, sample data, screens.
// README.md lists every option. To make a different app, replace this whole file.

const now = Date.now();
const min = 60 * 1000;
const hour = 60 * min;
const day = 24 * hour;

const derivativeNote = [
  "# مشتق و کاربردهایش",
  "",
  "مشتق، نرخِ تغییرِ یک کمیت را در یک لحظه نشان می‌دهد. اگر $f(x)$ تابعی پیوسته باشد، مشتق آن در نقطهٔ $x$ چنین تعریف می‌شود:",
  "",
  "$$",
  "f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}",
  "$$",
  "",
  "> مشتق در یک نقطه یعنی شیبِ خطِ مماس بر نمودار در همان نقطه.",
  "",
  "## جدول مشتق‌های پرکاربرد",
  "",
  "| تابع | مشتق | نکته |",
  "| --- | --- | --- |",
  "| $x^n$ | $n x^{n-1}$ | قاعدهٔ توان |",
  "| $\\sin x$ | $\\cos x$ | بر حسب رادیان |",
  "| $e^x$ | $e^x$ | مشتق برابر خودش |",
  "| $\\ln x$ | $\\frac{1}{x}$ | برای $x > 0$ |",
  "",
  "## قاعدهٔ زنجیره‌ای",
  "",
  "اگر $y = f(g(x))$ باشد، آن‌گاه:",
  "",
  "$$",
  "\\frac{dy}{dx} = f'(g(x)) \\cdot g'(x)",
  "$$",
  "",
  "برای نمونه، مشتق $\\sin(x^2)$ برابر است با:",
  "",
  "$$",
  "\\frac{d}{dx}\\sin(x^2) = 2x\\cos(x^2)",
  "$$",
  "",
  "## تمرین‌های مرور",
  "",
  "- [x] بازنویسی تعریف حدی مشتق",
  "- [ ] حل تمرین ۳ صفحهٔ ۴۲",
  "- [ ] مرور مشتق ضمنی",
  "- [ ] خلاصه‌کردن انتگرال‌ها در یک یادداشت جدا",
  "",
  "**نکته:** پیش از حفظ‌کردن فرمول‌ها، مفهوم شیبِ لحظه‌ای را با رسم نمودار تمرین کن.",
].join("\n");

const essayNote = [
  "# تفکر سیستمی در سازمان‌های کوچک",
  "",
  "## ایدهٔ اصلی",
  "",
  "سازمان فقط مجموعه‌ای از بخش‌های جدا نیست؛ رفتار هر بخش روی کل سامانه اثر می‌گذارد. می‌خواهم در این مقاله نشان دهم چرا حلِ سریعِ یک مشکل می‌تواند مشکلِ بزرگ‌تری بسازد.",
  "",
  "## ساختار پیشنهادی",
  "",
  "1. **مقدمه:** یک مثال روزمره از اثرِ جانبیِ راه‌حل‌ها",
  "2. **بدنه:** حلقه‌های بازخورد و تأخیر زمانی",
  "3. **جمع‌بندی:** سه پرسش برای تصمیم‌گیری سیستمی",
  "",
  "> راه‌حل درست، معمولاً جای دیگری از سامانه گران‌تر تمام می‌شود؛ سؤال این است که کجا؟",
  "",
  "یادداشت مرتبط: [[کش در وب؛ چند نکتهٔ کاربردی]]",
  "",
  "## منابع اولیه",
  "",
  "- [ ] فصل دوم *تفکر سیستمی* را دوباره بخوانم",
  "- [x] نمونهٔ شرکت‌های کوچک را جمع‌آوری کنم",
  "- [ ] با دو مدیر محصول گفت‌وگو کنم",
  "",
  "## جملهٔ کلیدی",
  "",
  "اگر می‌خواهیم تصمیم بهتری بگیریم، باید پیش از پرسیدن «چه کاری انجام دهیم؟» بپرسیم «این تصمیم چه چیزی را در جای دیگر تغییر می‌دهد؟»",
].join("\n");

const cacheNote = [
  "# کش در وب؛ چند نکتهٔ کاربردی",
  "",
  "کش یعنی نگه‌داشتن یک نتیجهٔ گران‌قیمت برای استفادهٔ دوباره. سه لایهٔ رایج:",
  "",
  "| لایه | نمونه | عمر مناسب |",
  "| --- | --- | --- |",
  "| مرورگر | `Cache-Control` | محتوای ثابت: طولانی |",
  "| شبکهٔ توزیع | CDN | چند ساعت تا چند روز |",
  "| سرور | کش درون‌حافظه | چند ثانیه تا چند دقیقه |",
  "",
  "## یک کش ساده با تاریخ انقضا",
  "",
  "```js",
  "const cache = new Map();",
  "",
  "function getOrSet(key, ttl, build) {",
  "  const hit = cache.get(key);",
  "  if (hit && hit.expires > Date.now()) return hit.value;",
  "  const value = build();",
  "  cache.set(key, { value, expires: Date.now() + ttl });",
  "  return value;",
  "}",
  "```",
  "",
  "> اولین قانون کش: **نام‌گذاری درست**. کلید باید همهٔ ورودی‌هایی را که روی خروجی اثر دارند در خود داشته باشد.",
  "",
  "- [x] نوشتن تست برای انقضای کش",
  "- [ ] اندازه‌گیری نرخ برخورد (hit rate)",
  "- [ ] بررسی invalidate شدن بعد از ویرایش",
].join("\n");

const midnightNote = [
  "# ایده‌های نیمه‌شب",
  "",
  "- یک خبرنامهٔ هفتگی از بهترین یادداشت‌های کاربران",
  "- حالت تمرکز: فقط یک یادداشت، بدون نوار کناری",
  "- خروجی PDF با فونت مناسب فارسی",
  "- بازخوانی [[طرح اولیهٔ مقالهٔ «تفکر سیستمی»]]", 
  "",
  "$$",
  "\\text{Quality} = \\text{Clarity} \\times \\text{Consistency}",
  "$$",
  "",
  "هر ایده‌ای که همین‌جا نوشته نشود، تا صبح فراموش می‌شود.",
].join("\n");

export default {
  name: "حاشیه",
  version: "1.2",
  tagline: "جایی آرام برای نوشتن، پروراندن و پیدا کردنِ دوبارهٔ ایده‌ها.",
  icon: "note", // logo and tab icon
  look: "paper", // paper | punch | bubble | terminal | studio
  currency: "IRR", // used by money fields
  storageKey: "hashiye-notes-1", // keep stable after launch to retain saved records

  // What the app saves. The first field of a type is its title.
  types: {
    note: {
      label: "یادداشت",
      plural: "یادداشت‌ها",
      fields: {
        title: { type: "text", label: "عنوان", required: true, placeholder: "عنوان یادداشت…" },
        body: { type: "longtext", label: "متن" },
        tags: { type: "text", label: "برچسب‌ها" },
        pinned: { type: "checkbox", label: "نشان‌شده" },
        favorite: { type: "checkbox", label: "محبوب" },
        createdAt: { type: "number", label: "زمان ایجاد" },
        updatedAt: { type: "number", label: "آخرین ویرایش" },
      },
      sample: [
        {
          title: "مشتق و کاربردهایش",
          body: derivativeNote,
          tags: "ریاضی، خلاصهٔ درس",
          pinned: true,
          favorite: true,
          createdAt: now - 2 * day,
          updatedAt: now - 12 * min,
        },
        {
          title: "طرح اولیهٔ مقالهٔ «تفکر سیستمی»",
          body: essayNote,
          tags: "نوشتن، مقاله",
          pinned: false,
          favorite: true,
          createdAt: now - 5 * day,
          updatedAt: now - 3 * hour,
        },
        {
          title: "کش در وب؛ چند نکتهٔ کاربردی",
          body: cacheNote,
          tags: "برنامه‌نویسی، وب",
          pinned: false,
          favorite: false,
          createdAt: now - day,
          updatedAt: now - day,
        },
        {
          title: "ایده‌های نیمه‌شب",
          body: midnightNote,
          tags: "شخصی، ایده",
          pinned: false,
          favorite: false,
          createdAt: now - 2 * day,
          updatedAt: now - 2 * day,
        },
      ],
    },
  },

  // The notebook block draws its own shell, sidebar and editor. The engine's outer chrome is hidden in CSS.
  screens: [
    {
      name: "یادداشت‌ها",
      icon: "note",
      blocks: [{ block: "notebook" }],
    },
  ],
};
