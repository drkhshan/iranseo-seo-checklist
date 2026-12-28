(function () {
  'use strict';

  const root = document.querySelector('.iransc-editor');
  if (!root) return;

  const manualInput = root.querySelector('.iransc-manual-data');
  const keywordInput = root.querySelector('#iransc-focus-keyword');
  const languageSelect = root.querySelector('.iransc-language');
  const groupsNode = root.querySelector('.iransc-groups');
  const scoreNode = root.querySelector('.iransc-score-value');
  const progressNode = root.querySelector('.iransc-progress span');
  const summaryNode = root.querySelector('.iransc-summary-text');
  let manual = safeJSON(manualInput.value, []).map(Number);
  let lastSnapshot = '';
  let syncing = false;
  const languageStorageKey = 'iransc_language';

  // 25 measurable checks; the remaining editorial and product checks are intentionally manual.
  const automated = [
    ['عنوان محتوا', 'عنوان اصلی نوشته یا محصول وارد شده است.', 'title'],
    ['طول عنوان مناسب است', 'عنوان در بازه تعیین‌شده در تنظیمات قرار دارد.', 'title-length'],
    ['عبارت هدف در عنوان آمده', 'عبارت کلیدی هدف در عنوان دیده می‌شود.', 'keyword-title'],
    ['متن اصلی وجود دارد', 'برای صفحه محتوای اصلی نوشته شده است.', 'body'],
    ['تعداد واژه به حداقل رسیده', 'تعداد واژه‌های متن اصلی به حد تنظیم‌شده رسیده است.', 'word-count'],
    ['عبارت هدف در ابتدای متن آمده', 'عبارت هدف در ۱۵۰ واژه اول دیده می‌شود.', 'keyword-opening'],
    ['عبارت هدف در متن آمده', 'عبارت هدف در متن اصلی دیده می‌شود.', 'keyword-body'],
    ['توضیح کوتاه نوشته شده', 'خلاصه نوشته یا توضیح کوتاه محصول خالی نیست.', 'excerpt'],
    ['عنوان‌های بخش‌بندی وجود دارند', 'حداقل یک تیتر H2 در محتوا وجود دارد.', 'h2'],
    ['ترتیب تیترها منطقی است', 'تیترها از سطح H2 به H3 می‌روند و سطحی را بی‌دلیل جا نمی‌اندازند.', 'heading-order'],
    ['فقط یک تیتر اصلی در متن هست', 'در محتوای بدنه، حداکثر یک H1 وجود دارد.', 'single-h1'],
    ['پاراگراف‌ها قابل‌خواندن‌اند', 'پاراگراف خیلی طولانی (بیش از ۱۲۰ واژه) پیدا نشد.', 'paragraph-length'],
    ['تصویر در محتوا وجود دارد', 'حداقل یک تصویر در متن دیده می‌شود.', 'image'],
    ['تصاویر متن جایگزین دارند', 'همه تصاویر محتوا دارای متن جایگزین هستند.', 'image-alt'],
    ['لینک در محتوا وجود دارد', 'حداقل یک پیوند در متن دیده می‌شود.', 'link'],
    ['لینک داخلی وجود دارد', 'حداقل یک پیوند به همین سایت وجود دارد.', 'internal-link'],
    ['لینک بیرونی مرتبط وجود دارد', 'حداقل یک پیوند به دامنه‌ای بیرون از سایت وجود دارد.', 'external-link'],
    ['فهرست برای اسکن سریع استفاده شده', 'محتوا یک فهرست شماره‌دار یا نشانه‌دار دارد.', 'list'],
    ['جدول اطلاعاتی وجود دارد', 'در صورت نیاز، داده‌ها در جدول ساختارمند آمده‌اند.', 'table'],
    ['نشانیک خوانا تنظیم شده', 'نامک صفحه خالی نیست و با فاصله یا نویسه نامناسب نوشته نشده.', 'slug'],
    ['عبارت هدف در نامک دیده می‌شود', 'اگر نامک لاتین است، عبارت هدف یا صورت لاتین آن در آن آمده است.', 'keyword-slug'],
    ['محتوا بیش از حد کوتاه نیست', 'متن اصلی حداقل ۳۰۰ واژه دارد.', 'minimum-300'],
    ['تعداد تیترها متناسب است', 'برای هر بخش اصلی، تیتر جداگانه در متن وجود دارد.', 'heading-count'],
    ['ویدئو یا رسانه تعبیه‌شده شناسایی شد', 'در صورت نیاز به رسانه، یک ویدئو یا محتوای تعبیه‌شده در بدنه وجود دارد.', 'embed'],
    ['ساختار پرسش و پاسخ شناسایی شد', 'نشانه‌هایی از پرسش و پاسخ در متن دیده می‌شود.', 'faq']
  ];

  const manualGroups = [
    ['کیفیت و هدف محتوا', [
      'هدف صفحه و نیاز اصلی مخاطب پیش از نگارش مشخص شده است.',
      'محتوا دقیقاً به پرسش یا نیاز جست‌وجوکننده پاسخ می‌دهد.',
      'پاسخ یا نتیجه اصلی در ابتدای صفحه روشن است.',
      'اطلاعات مهم با جزئیات کافی و بدون حاشیه ارائه شده‌اند.',
      'محتوا ارزش تازه‌ای فراتر از بازنویسی نتایج دیگر دارد.',
      'ادعاهای تخصصی با تجربه، منبع یا مدرک پشتیبانی شده‌اند.',
      'اطلاعات حساس و پرریسک توسط فرد آگاه بازبینی شده‌اند.',
      'داده‌ها، آمارها و نقل‌قول‌ها منبع قابل پیگیری دارند.',
      'محتوا با واقعیت محصول یا خدمت ارائه‌شده سازگار است.',
      'وعده قطعی یا ادعای اغراق‌آمیز بدون پشتوانه ندارد.',
      'محدودیت‌ها و شرایط استفاده به‌روشنی بیان شده‌اند.',
      'برای مخاطب مشخص سایت نوشته شده، نه صرفاً برای موتور جست‌وجو.',
      'نمونه، مثال یا توضیح عملی به فهم موضوع کمک می‌کند.',
      'تفاوت این صفحه با صفحات هم‌موضوع سایت مشخص است.',
      'محتوا با جست‌وجوی هدف و مرحله تصمیم‌گیری کاربر هماهنگ است.',
      'موضوع صفحه در عنوان، مقدمه و نتیجه‌گیری یکپارچه مانده است.',
      'پایان محتوا جمع‌بندی یا اقدام بعدی مفیدی به مخاطب می‌دهد.'
    ]],
    ['خوانایی و نگارش', [
      'جمله‌ها روشن، روان و بدون پیچیدگی غیرضروری هستند.',
      'هر پاراگراف یک ایده اصلی را دنبال می‌کند.',
      'غلط املایی و نگارشی متن اصلاح شده است.',
      'نیم‌فاصله، نشانه‌گذاری و فاصله‌گذاری فارسی یکدست است.',
      'واژه‌های تخصصی در صورت نیاز برای مخاطب توضیح داده شده‌اند.',
      'از تکرار بی‌دلیل یک عبارت برای دست‌کاری رتبه پرهیز شده است.',
      'لحن متن با برند و مخاطبان سایت هماهنگ است.',
      'متن در موبایل به‌راحتی اسکن و خوانده می‌شود.',
      'فهرست‌ها برای موارد واقعاً فهرست‌پذیر استفاده شده‌اند.',
      'جدول‌ها در موبایل قابل‌استفاده و قابل‌فهم هستند.',
      'تأکیدهای بصری محدود و معنادار هستند.',
      'مخفف‌ها و اصطلاحات مبهم تعریف شده‌اند.',
      'متن تبلیغاتی از اطلاعات کاربردی جدا و متعادل است.',
      'جمله‌های مجهول یا طولانی تا حد امکان ساده شده‌اند.',
      'عنوان هر بخش با محتوای همان بخش تطابق دارد.',
      'متن جایگزین تصویر به فارسی طبیعی و توصیفی نوشته شده است.',
      'خوانایی متن با مرور سریع در نمایش موبایل بررسی شده است.'
    ]],
    ['عنوان، اسنیپت و هدف‌گذاری', [
      'عنوان صفحه منحصربه‌فرد و توصیفی است.',
      'عنوان، موضوع یا فایده صفحه را برای کاربر روشن می‌کند.',
      'عبارت هدف به‌شکل طبیعی در عنوان به‌کار رفته است.',
      'عنوان برای نتیجه جست‌وجو جذاب است و وعده نادرست نمی‌دهد.',
      'توضیح متا در افزونه سئو یا تنظیمات سایت بازبینی شده است.',
      'توضیح متا خلاصه‌ای دقیق و دعوت‌کننده از صفحه ارائه می‌کند.',
      'عبارت هدف و عبارت‌های نزدیک به‌صورت طبیعی پخش شده‌اند.',
      'صفحه برای یک موضوع اصلی روشن بهینه شده است.',
      'نامک کوتاه، خوانا و بدون واژه‌های زائد است.',
      'عنوان و توضیح متا با محتوای واقعی صفحه سازگارند.',
      'این صفحه با صفحه دیگری از سایت برای همان هدف رقابت نمی‌کند.',
      'عبارت‌های هم‌معنی و پرسش‌های مرتبط بررسی شده‌اند.',
      'محتوا قصد جست‌وجوی راهنما، مقایسه یا خرید را درست پاسخ می‌دهد.',
      'پیش‌نمایش عنوان و توضیح در نتایج جست‌وجو بازبینی شده است.',
      'برای واژه هدف، صفحه مناسب نوع جست‌وجو انتخاب شده است.',
      'از انباشتن عبارت کلیدی در عنوان و تیترها پرهیز شده است.',
      'در صورت نیاز، عنوان اجتماعی و تصویر اشتراک‌گذاری تنظیم شده‌اند.'
    ]],
    ['ساختار و پیوندها', [
      'ساختار تیترها موضوع را به بخش‌های قابل‌فهم تقسیم می‌کند.',
      'تیتر اصلی صفحه با تیترهای داخل بدنه اشتباه گرفته نشده است.',
      'تیترهای H2 و H3 توصیفی و مفید برای اسکن صفحه هستند.',
      'لینک‌های داخلی به صفحات مرتبط و معتبر سایت می‌رسند.',
      'متن لینک داخلی مقصد را برای کاربر توضیح می‌دهد.',
      'صفحات مهم مرتبط از این محتوا لینک دریافت می‌کنند.',
      'لینک‌های بیرونی به منبع قابل اعتماد و مرتبط اشاره می‌کنند.',
      'لینک‌های شکسته یا مقصدهای تغییرکرده بررسی شده‌اند.',
      'لینک‌های بازشونده در پنجره جدید رفتار مناسبی دارند.',
      'پیوندهای همکاری یا تبلیغاتی طبق سیاست سایت علامت‌گذاری شده‌اند.',
      'فهرست مطالب برای محتوای طولانی در نظر گرفته شده است.',
      'ناوبری خرده‌نان سایت برای این صفحه درست نمایش داده می‌شود.',
      'صفحه از صفحات یتیم و بدون لینک داخلی نیست.',
      'پیوندهای داخل متن در موبایل به‌راحتی قابل لمس هستند.',
      'عبارت‌های عمومی مثل «اینجا کلیک کنید» جای متن لینک دقیق را نگرفته‌اند.',
      'تکرار لینک به یک مقصد در همان بخش ضروری و طبیعی است.',
      'لینک‌های مهم در مسیر خواندن محتوا جای مناسبی دارند.'
    ]],
    ['تصاویر و رسانه', [
      'تصویر شاخص با موضوع صفحه ارتباط مستقیم دارد.',
      'تصاویر مجوز استفاده یا مالکیت روشن دارند.',
      'متن جایگزین تصویر محتوای دیداری را دقیق توصیف می‌کند.',
      'برای تصویر تزئینی، متن جایگزین مزاحم و تکراری وارد نشده است.',
      'نام فایل تصویر توصیفی و قابل فهم انتخاب شده است.',
      'ابعاد تصویر با اندازه نمایش آن متناسب است.',
      'حجم تصاویر برای بارگذاری سریع کاهش یافته است.',
      'فرمت مناسب و مدرن تصویر در صورت پشتیبانی استفاده شده است.',
      'تصویر شاخص برش مناسبی در موبایل و دسکتاپ دارد.',
      'برای نمودار یا تصویر پیچیده، توضیح متنی جایگزین وجود دارد.',
      'ویدئو در صورت استفاده، عنوان و توضیح روشن دارد.',
      'زیرنویس یا متن جایگزین برای محتوای صوتی و ویدئویی فراهم است.',
      'رسانه ضروری پیش از بخش‌های کم‌اهمیت بارگذاری می‌شود.',
      'تصاویر تکراری یا بی‌ارتباط از صفحه حذف شده‌اند.',
      'حق نشر، نام عکاس یا اعتبار منبع در صورت نیاز ذکر شده است.',
      'بارگذاری تنبل تصویر با نمایش بخش بالای صفحه تداخل ندارد.',
      'نسخه‌های تصویر در شبکه اجتماعی و پیش‌نمایش درست دیده می‌شوند.'
    ]],
    ['تجربه کاربری و فنی', [
      'صفحه در موبایل بدون اسکرول افقی یا به‌هم‌ریختگی نمایش داده می‌شود.',
      'متن و پس‌زمینه کنتراست کافی برای خواندن دارند.',
      'اندازه و فاصله دکمه‌ها برای لمس با انگشت مناسب است.',
      'صفحه در اتصال معمولی با سرعت قابل قبول باز می‌شود.',
      'محتوای اصلی بدون اجرای اسکریپت غیرضروری قابل دسترسی است.',
      'صفحه وضعیت HTTPS امن سایت را حفظ می‌کند.',
      'فرم‌ها و دکمه‌های دعوت به اقدام در موبایل کار می‌کنند.',
      'خطاهای نمایش در مرورگرهای رایج بررسی شده‌اند.',
      'رنگ به‌تنهایی برای انتقال معنی یا وضعیت استفاده نشده است.',
      'متن و کنترل‌ها با صفحه‌خوان و صفحه‌کلید قابل دسترسی هستند.',
      'پاپ‌آپ‌ها مانع خواندن یا بستن صفحه نمی‌شوند.',
      'بنر کوکی یا اعلان‌ها محتوای اصلی را نمی‌پوشانند.',
      'چیدمان محتوا هنگام بارگذاری رسانه جابه‌جایی آزاردهنده ندارد.',
      'صفحه در ابزارهای تجربه صفحه و داده‌های میدانی بررسی شده است.',
      'صفحه از برچسب canonical درست در تنظیمات سایت برخوردار است.',
      'وضعیت index و follow در تنظیمات فنی صفحه بررسی شده است.',
      'نسخه موبایل و دسکتاپ محتوای اصلی یکسانی ارائه می‌کنند.'
    ]],
    ['اعتبار، نگهداری و انتشار', [
      'نام نویسنده یا مسئول محتوا مشخص است.',
      'اطلاعات تماس و هویت کسب‌وکار در سایت قابل پیدا کردن است.',
      'تاریخ انتشار یا به‌روزرسانی با واقعیت محتوا سازگار است.',
      'محتوای قدیمی و وابسته به زمان بازبینی شده است.',
      'تغییرات مهم نسبت به نسخه قبلی در صورت نیاز توضیح داده شده‌اند.',
      'صفحات حقوقی و سیاست بازگشت یا حریم خصوصی مرتبط در دسترس‌اند.',
      'نقد، نظر یا تجربه مشتری واقعی و شفاف نمایش داده می‌شود.',
      'برای موضوعات حساس، مسئول بازبینی و تخصص او قابل تشخیص است.',
      'منابع استفاده‌شده معتبر، به‌روز و قابل پیگیری هستند.',
      'وضعیت ایندکس و خطاهای صفحه در ابزارهای وبمستر بررسی شده‌اند.',
      'آدرس نسخه نهایی پیش از انتشار بازبینی شده است.',
      'صفحه پیش‌نمایش اجتماعی و تصویر اشتراک‌گذاری درستی دارد.',
      'داده ساختاریافته با نوع واقعی محتوا تطبیق دارد.',
      'صفحه با صفحات مشابه سایت مقایسه و از تکرار بی‌فایده پاک شده است.',
      'برنامه بازبینی دوره‌ای برای محتوای مهم مشخص شده است.',
      'صفحه پس از انتشار از نظر لینک و نمایش واقعی بررسی خواهد شد.',
      'دعوت به اقدام بعدی با نیاز کاربر و هدف صفحه هماهنگ است.'
    ]],
    ['بهینه‌سازی محصول', [
      'نام محصول دقیق، قابل‌فهم و متمایز از محصولات مشابه است.',
      'ویژگی‌های کلیدی محصول در ابتدای توضیحات روشن هستند.',
      'توضیحات محصول اختصاصی است و از کپی سازنده فراتر می‌رود.',
      'کاربرد و مناسب‌بودن محصول برای گروه مخاطب شرح داده شده است.',
      'مشخصات، اندازه، جنس یا سازگاری محصول دقیق ثبت شده‌اند.',
      'قیمت و وضعیت موجودی با اطلاعات واقعی فروشگاه هماهنگ است.',
      'گزینه‌ها و تنوع محصول برای خریدار واضح هستند.',
      'شرایط ارسال، تحویل و هزینه‌های مرتبط روشن هستند.',
      'قوانین بازگشت، ضمانت و خدمات پس از فروش پیدا و قابل فهم‌اند.',
      'تصاویر محصول از زوایا و جزئیات لازم تهیه شده‌اند.',
      'تصاویر محصول رنگ و ظاهر واقعی کالا را نشان می‌دهند.',
      'مزیت محصول با شواهد یا مشخصات قابل سنجش توضیح داده شده است.',
      'پرسش‌های رایج خریداران پیش از خرید پاسخ داده شده‌اند.',
      'دعوت به خرید و دکمه افزودن به سبد واضح و در دسترس است.',
      'نظرات خریداران واقعی، مرتبط و بدون دست‌کاری نمایش داده می‌شوند.',
      'محصول به دسته‌بندی درست و مسیر خرده‌نان مناسب متصل است.',
      'داده‌های محصول در نتایج غنی با صفحه و موجودی واقعی تطابق دارند.'
    ]]
  ];

  const automatedEn = [
    ['Content title is set', 'A main title is present for the post or product.'], ['Title length is in range', 'The title fits the limits configured in Settings.'], ['Focus keyword is in the title', 'The focus keyword appears in the title.'], ['Main content is present', 'The page has primary written content.'], ['Minimum word count is met', 'The main text meets the configured word count.'], ['Keyword appears near the beginning', 'The focus keyword appears within the first 150 words.'], ['Keyword appears in the body', 'The focus keyword appears in the main text.'], ['Excerpt is written', 'The post excerpt or product short description is not empty.'], ['Section headings are present', 'The content contains at least one H2 heading.'], ['Heading order is logical', 'Heading levels do not skip down by more than one level.'], ['No more than one H1 in the body', 'The content body has one or fewer H1 headings.'], ['Paragraphs are easy to scan', 'No paragraph longer than 120 words was found.'], ['An image is present', 'The content contains at least one image.'], ['Images have alt text', 'Every content image has non-empty alt text.'], ['A link is present', 'The content contains at least one link.'], ['An internal link is present', 'At least one link points to this website.'], ['An external link is present', 'At least one link points to another domain.'], ['A list helps scanning', 'The content contains a bulleted or numbered list.'], ['A data table is present', 'Structured tabular data appears in the content.'], ['Readable slug is set', 'The slug is set and has no spaces or invalid characters.'], ['Focus keyword appears in slug', 'The slug contains the focus keyword.'], ['Content is not very short', 'The main text contains at least 300 words.'], ['Heading count is reasonable', 'The number of headings is proportionate to the content.'], ['Embedded media is detected', 'An embedded video or media item is present when needed.'], ['FAQ content is detected', 'The text includes a question and answer pattern.']
  ];

  const manualGroupsEn = [
    ['Content quality and purpose', [
      'The page goal and audience need were defined before writing.', 'The content directly answers the searcher’s question or need.', 'The main answer or outcome is clear near the beginning.', 'Key information is covered in useful detail without filler.', 'The page adds value beyond rewriting other search results.', 'Expert claims are supported by experience, sources, or evidence.', 'Sensitive or high-risk information was reviewed by a qualified person.', 'Data, statistics, and quotations have traceable sources.', 'The content matches the product or service actually offered.', 'There are no unsupported guarantees or exaggerated claims.', 'Limitations and terms of use are clearly explained.', 'The page is written for a real audience, not only for search engines.', 'Examples or practical explanations make the topic easier to understand.', 'The page is clearly differentiated from similar pages on the site.', 'The content matches the search goal and decision stage.', 'The title, introduction, and conclusion stay focused on one topic.', 'The ending offers a useful takeaway or next step.'
    ]],
    ['Readability and writing', [
      'Sentences are clear and avoid unnecessary complexity.', 'Each paragraph develops one main idea.', 'Spelling and grammar have been reviewed.', 'Punctuation and spacing are consistent.', 'Specialist terms are explained when the audience needs it.', 'Unnecessary repetition for ranking manipulation has been removed.', 'The tone fits the brand and its audience.', 'The text is easy to scan on a mobile screen.', 'Lists are used for information that is genuinely list-like.', 'Tables remain usable and understandable on mobile.', 'Visual emphasis is limited and meaningful.', 'Abbreviations and unclear terms are defined.', 'Promotional copy is balanced with useful information.', 'Long or passive sentences have been simplified where practical.', 'Each section heading matches the content below it.', 'Image alt text is natural and describes the image.', 'Readability was checked in the mobile layout.'
    ]],
    ['Title, snippet, and targeting', [
      'The page title is unique and descriptive.', 'The title makes the page topic or benefit clear.', 'The focus keyword is used naturally in the title.', 'The title is appealing without making a false promise.', 'The meta description was reviewed in the SEO plugin or site settings.', 'The meta description accurately summarizes and invites a visit.', 'The focus keyword and related terms are used naturally.', 'The page targets one clear primary topic.', 'The slug is short, readable, and free of unnecessary words.', 'The title and meta description match the actual content.', 'This page does not compete with another site page for the same intent.', 'Synonyms and related questions were considered.', 'The content answers the right informational, comparison, or purchase intent.', 'The search-result title and description preview was reviewed.', 'The page type fits the target search query.', 'The keyword is not stuffed into the title or headings.', 'Social title and share image are set when needed.'
    ]],
    ['Structure and links', [
      'Headings divide the topic into understandable sections.', 'The page title is distinct from headings inside the body.', 'H2 and H3 headings describe their sections and aid scanning.', 'Internal links point to relevant, useful pages on the site.', 'Internal link text describes its destination.', 'Related important pages link to this content.', 'External links point to relevant, trustworthy sources.', 'Broken links and redirected destinations were checked.', 'Links that open a new tab behave appropriately.', 'Sponsored links are marked according to site policy.', 'A table of contents is considered for long content.', 'Breadcrumb navigation displays correctly for this page.', 'The page is not orphaned without internal links.', 'Links are easy to tap on mobile.', 'Vague link text like “click here” has been replaced where useful.', 'Repeated links to the same destination are necessary and natural.', 'Important links appear at a useful point in the reading flow.'
    ]],
    ['Images and media', [
      'The featured image is directly relevant to the page.', 'Image ownership or usage rights are clear.', 'Alt text accurately describes the visual content.', 'Decorative images do not have distracting or repetitive alt text.', 'Image filenames are descriptive and understandable.', 'Image dimensions fit their displayed size.', 'Image file sizes are optimized for faster loading.', 'A suitable modern image format is used when supported.', 'The featured image crops well on mobile and desktop.', 'Complex charts or images have a text explanation.', 'Videos have clear titles and descriptions when used.', 'Captions or transcripts are available for audio and video.', 'Critical media loads before less important media.', 'Duplicate or irrelevant images have been removed.', 'Copyright or creator credit is given when required.', 'Lazy loading does not delay visible above-the-fold images.', 'Social previews show the intended image correctly.'
    ]],
    ['User experience and technical checks', [
      'The mobile page has no horizontal overflow or broken layout.', 'Text and background have enough contrast.', 'Buttons have comfortable touch size and spacing.', 'The page loads at an acceptable speed on a typical connection.', 'Primary content is available without unnecessary scripts.', 'The page keeps the site’s secure HTTPS connection.', 'Forms and calls to action work on mobile.', 'The layout was checked in common browsers.', 'Color is not the only way meaning or status is conveyed.', 'Text and controls work with keyboard and screen reader navigation.', 'Popups do not block reading or make the page hard to close.', 'Cookie notices and alerts do not cover the main content.', 'Media loading does not cause disruptive layout shifts.', 'Page experience and field data were reviewed in available tools.', 'The canonical URL is correct in site settings.', 'Index and follow settings were reviewed for this page.', 'Mobile and desktop versions provide the same primary content.'
    ]],
    ['Trust, maintenance, and publishing', [
      'The author or content owner is identified.', 'Business identity and contact information are easy to find.', 'Publish and update dates match the content history.', 'Time-sensitive older information has been reviewed.', 'Important changes from an earlier version are explained when useful.', 'Relevant legal, return, and privacy policies are available.', 'Customer reviews and experiences are authentic and transparent.', 'Review responsibility and expertise are clear for sensitive topics.', 'Sources are reliable, current, and traceable.', 'Indexing status and page errors were checked in webmaster tools.', 'The final URL was reviewed before publishing.', 'The social preview and share image are correct.', 'Structured data matches the actual content type.', 'The page was compared with similar site pages to remove needless duplication.', 'A review schedule is set for important content.', 'The live page will be checked for links and display after publishing.', 'The next call to action fits the page goal and user need.'
    ]],
    ['Product optimization', [
      'The product name is clear and distinct from similar products.', 'Key product features are clear near the start of the description.', 'The product description is original and goes beyond copied supplier text.', 'Use cases and audience fit are explained.', 'Specifications, size, materials, or compatibility are accurate.', 'Price and stock status match the store’s actual information.', 'Product options and variations are clear to shoppers.', 'Shipping, delivery, and related costs are explained.', 'Returns, warranty, and after-sales terms are easy to find.', 'Product images show the necessary angles and details.', 'Product images represent the item’s real color and appearance.', 'Benefits are explained with evidence or measurable specifications.', 'Common buyer questions are answered before purchase.', 'The purchase call to action and add-to-cart button are clear.', 'Customer reviews are relevant and not manipulated.', 'The product is assigned to the right category and breadcrumb path.', 'Rich product data matches the page and actual stock status.'
    ]]
  ];

  const interfaceText = {
    fa: { brand: 'بررسی سئو', subtitle: 'چک‌لیست زنده محتوا', language: 'زبان', completed: 'تکمیل‌شده', focusKeyword: 'عبارت کلیدی هدف', keywordHelp: 'برای بررسی حضور عبارت در عنوان و محتوا', expand: 'باز کردن همه بخش‌ها', collapse: 'بستن همه بخش‌ها', note: 'بررسی‌های خودکار راهنما هستند؛ کیفیت، صحت و تجربه واقعی کاربر را خودتان ارزیابی کنید. تکمیل چک‌لیست تضمین رتبه در نتایج جست‌وجو نیست.', autoGroup: 'بررسی خودکار', auto: 'خودکار', manual: 'بازبینی شما', manualHint: 'بازبینی انسانی لازم است؛ در صورت رعایت‌شدن این مورد، تیک بزنید.', summary: '%1$s از %2$s معیار بررسی شده', siteLanguage: 'زبان وردپرس', titleLength: 'طول عنوان مناسب است', placeholder: 'عبارت کلیدی هدف' },
    en: { brand: 'SEO checklist', subtitle: 'Live content checklist', language: 'Language', completed: 'Complete', focusKeyword: 'Focus keyword', keywordHelp: 'Used to check the keyword in the title and content', expand: 'Expand all sections', collapse: 'Collapse all sections', note: 'Automatic checks are guidance. Review content quality, accuracy, and real user experience yourself. Completing this checklist does not guarantee search rankings.', autoGroup: 'Automatic checks', auto: 'Automatic', manual: 'Your review', manualHint: 'Review this item yourself and check it when it is satisfied.', summary: '%1$s of %2$s checks complete', siteLanguage: 'WordPress language', titleLength: 'Title length is in range', placeholder: 'Enter a focus keyword' }
  };
  const interfaceSources = { brand: 'بررسی سئو', subtitle: 'چک‌لیست زنده محتوا', language: 'زبان', completed: 'تکمیل‌شده', focusKeyword: 'عبارت کلیدی هدف', keywordHelp: 'برای بررسی حضور عبارت در عنوان و محتوا', expand: 'باز کردن همه بخش‌ها', collapse: 'بستن همه بخش‌ها', note: 'بررسی‌های خودکار راهنما هستند؛ کیفیت، صحت و تجربه واقعی کاربر را خودتان ارزیابی کنید. تکمیل چک‌لیست تضمین رتبه در نتایج جست‌وجو نیست.', autoGroup: 'بررسی خودکار', auto: 'خودکار', manual: 'بازبینی شما', manualHint: 'بازبینی انسانی لازم است؛ در صورت رعایت‌شدن این مورد، تیک بزنید.', siteLanguage: 'زبان وردپرس', placeholder: 'مثلاً: خرید کفش ورزشی' };
  function gettext(value) {
    return window.wp && wp.i18n && wp.i18n.__ ? wp.i18n.__(value, 'iranseo-seo-checklist') : value;
  }
  function currentLanguage() {
    if (languageSelect.value !== 'site') return languageSelect.value;
    const siteLanguage = (document.documentElement.lang || '').toLowerCase();
    if (siteLanguage.indexOf('fa') === 0) return 'fa';
    if (siteLanguage.indexOf('en') === 0) return 'en';
    return 'site';
  }
  function translated(valueFa, valueEn) {
    return currentLanguage() === 'en' ? valueEn : (currentLanguage() === 'fa' ? valueFa : gettext(valueFa));
  }
  function displayNumber(value) {
    const locale = currentLanguage() === 'fa' ? 'fa-IR' : (currentLanguage() === 'en' ? 'en-US' : (document.documentElement.lang || 'en-US'));
    return Number(value).toLocaleString(locale);
  }
  function applyLanguage() {
    const language = currentLanguage();
    root.dir = language === 'fa' ? 'rtl' : (language === 'en' ? 'ltr' : root.dataset.siteDirection);
    root.querySelectorAll('[data-i18n]').forEach(node => {
      const key = node.dataset.i18n;
      node.textContent = language === 'site' ? gettext(interfaceSources[key] || '') : interfaceText[language][key];
    });
    languageSelect.setAttribute('aria-label', translated('زبان چک‌لیست', 'Checklist language'));
    languageSelect.options[0].textContent = translated('زبان وردپرس', 'WordPress language');
    keywordInput.placeholder = translated(interfaceSources.placeholder, interfaceText.en.placeholder);
    render();
  }

  const items = [];
  automated.forEach((item, index) => items.push({ id: index + 1, text: item[0], hint: item[1], textEn: automatedEn[index][0], hintEn: automatedEn[index][1], rule: item[2], group: 0 }));
  let manualId = automated.length + 1;
  manualGroups.forEach((group, groupIndex) => {
    group[1].forEach((text, textIndex) => items.push({ id: manualId++, text, hint: 'بازبینی انسانی لازم است؛ در صورت رعایت‌شدن این مورد، تیک بزنید.', textEn: manualGroupsEn[groupIndex][1][textIndex], hintEn: interfaceText.en.manualHint, rule: null, group: groupIndex + 1 }));
  });
  const groupNames = ['بررسی خودکار', ...manualGroups.map(group => group[0])];
  const groupNamesEn = [interfaceText.en.autoGroup, ...manualGroupsEn.map(group => group[0])];
  const total = items.length;

  function safeJSON(value, fallback) { try { return JSON.parse(value); } catch (_) { return fallback; } }
  function normalize(value) { return String(value || '').toLocaleLowerCase('fa').replace(/[ي]/g, 'ی').replace(/[ك]/g, 'ک').replace(/\s+/g, ' ').trim(); }
  function getSnapshot() {
    const editor = window.wp && wp.data && wp.data.select('core/editor');
    let title = '', content = '', excerpt = '', slug = '';
    if (editor) {
      title = editor.getEditedPostAttribute('title') || '';
      content = editor.getEditedPostAttribute('content') || '';
      excerpt = editor.getEditedPostAttribute('excerpt') || '';
      slug = editor.getEditedPostAttribute('slug') || '';
    } else {
      title = document.querySelector('#title')?.value || '';
      content = document.querySelector('#content')?.value || '';
      excerpt = document.querySelector('#excerpt')?.value || '';
      slug = document.querySelector('#post_name')?.value || '';
    }
    const parser = new DOMParser();
    const doc = parser.parseFromString(content, 'text/html');
    const text = (doc.body.textContent || '').replace(/\u00a0/g, ' ').trim();
    const words = text ? text.split(/\s+/).filter(Boolean) : [];
    const images = Array.from(doc.querySelectorAll('img'));
    const links = Array.from(doc.querySelectorAll('a[href]'));
    const headings = Array.from(doc.querySelectorAll('h1,h2,h3,h4,h5,h6'));
    const domain = location.hostname.replace(/^www\./, '');
    return { title: String(title), content: String(content), excerpt: String(excerpt), slug: String(slug), text, words, images, links, headings, domain, doc };
  }

  function runRule(rule, data, keyword) {
    const title = normalize(data.title), body = normalize(data.text), kw = normalize(keyword);
    const headings = data.headings.map(node => Number(node.tagName.slice(1)));
    switch (rule) {
      case 'title': return !!title;
      case 'title-length': return data.title.trim().length >= Number(root.dataset.minTitle) && data.title.trim().length <= Number(root.dataset.maxTitle);
      case 'keyword-title': return !!kw && title.includes(kw);
      case 'body': return data.words.length > 0;
      case 'word-count': return data.words.length >= Number(root.dataset.minWords);
      case 'keyword-opening': return !!kw && normalize(data.words.slice(0, 150).join(' ')).includes(kw);
      case 'keyword-body': return !!kw && body.includes(kw);
      case 'excerpt': return !!normalize(data.excerpt);
      case 'h2': return data.doc.querySelectorAll('h2').length > 0;
      case 'heading-order': return headings.length > 0 && headings.every((level, i) => i === 0 || level <= headings[i - 1] + 1);
      case 'single-h1': return data.headings.length > 0 && data.doc.querySelectorAll('h1').length <= 1;
      case 'paragraph-length': return Array.from(data.doc.querySelectorAll('p')).every(p => (p.textContent.trim().split(/\s+/).filter(Boolean).length) <= 120);
      case 'image': return data.images.length > 0;
      case 'image-alt': return data.images.length > 0 && data.images.every(img => img.hasAttribute('alt') && (img.getAttribute('alt') || '').trim().length > 0);
      case 'link': return data.links.length > 0;
      case 'internal-link': return data.links.some(a => { try { return new URL(a.href, location.href).hostname.replace(/^www\./, '') === data.domain; } catch (_) { return false; } });
      case 'external-link': return data.links.some(a => { try { return new URL(a.href, location.href).hostname.replace(/^www\./, '') !== data.domain; } catch (_) { return false; } });
      case 'list': return !!data.doc.querySelector('ul,ol');
      case 'table': return !!data.doc.querySelector('table');
      case 'slug': return !!data.slug && !/[\s#?]/.test(data.slug);
      case 'keyword-slug': {
        let decodedSlug = data.slug;
        try { decodedSlug = decodeURIComponent(data.slug); } catch (_) {}
        return !!kw && normalize(decodedSlug.replace(/[-_]/g, ' ')).includes(kw);
      }
      case 'minimum-300': return data.words.length >= 300;
      case 'heading-count': return data.headings.length > 0 && data.headings.length <= Math.max(2, Math.ceil(data.words.length / 120));
      case 'embed': return !!data.doc.querySelector('iframe,video,audio,blockquote.wp-embedded-content,.wp-block-embed');
      case 'faq': return /(^|\n|\?|؟).{3,100}(\?|؟)/.test(data.text);
      default: return false;
    }
  }

  function syncMeta() {
    manualInput.value = JSON.stringify(manual);
    manualInput.name = 'iransc_manual_checks';
    keywordInput.name = 'iransc_focus_keyword';
    const editor = window.wp && wp.data && wp.data.select('core/editor');
    if (editor && !syncing) {
      const current = editor.getEditedPostAttribute('meta') || {};
      syncing = true;
      wp.data.dispatch('core/editor').editPost({ meta: Object.assign({}, current, { _iransc_manual_checks: manual, _iransc_focus_keyword: keywordInput.value }) });
      syncing = false;
    }
  }

  function render() {
    const data = getSnapshot();
    const keyword = keywordInput.value;
    const openState = Array.from(groupsNode.querySelectorAll('.iransc-group')).map(section => section.open);
    const done = new Set(manual);
    const language = currentLanguage();
    const result = items.map(item => ({ ...item, label: language === 'en' ? item.textEn : (language === 'fa' ? item.text : gettext(item.text)), hintText: language === 'en' ? item.hintEn : (language === 'fa' ? item.hint : gettext(item.hint)), checked: item.rule ? runRule(item.rule, data, keyword) : done.has(item.id) }));
    const completed = result.filter(item => item.checked).length;
    const percent = Math.round(completed * 100 / total);
    scoreNode.textContent = language === 'en' ? `${displayNumber(percent)}%` : `${displayNumber(percent)}٪`;
    progressNode.style.width = percent + '%';
    const summaryTemplate = language === 'en' ? interfaceText.en.summary : (language === 'fa' ? interfaceText.fa.summary : gettext('%1$s از %2$s معیار بررسی شده'));
    summaryNode.textContent = summaryTemplate.replace('%1$s', displayNumber(completed)).replace('%2$s', displayNumber(total));
    groupsNode.replaceChildren();

    groupNames.forEach((name, index) => {
      const list = result.filter(item => item.group === index);
      const checkedCount = list.filter(item => item.checked).length;
      const section = document.createElement('details');
      section.className = 'iransc-group';
      section.open = index < openState.length ? openState[index] : (index === 0 || checkedCount < list.length);
      const summary = document.createElement('summary');
      const label = document.createElement('span'); label.className = 'iransc-group-label'; label.textContent = language === 'en' ? groupNamesEn[index] : (language === 'fa' ? name : gettext(name));
      const count = document.createElement('span'); count.className = 'iransc-group-count'; count.textContent = `${displayNumber(checkedCount)} / ${displayNumber(list.length)}`;
      summary.append(label, count); section.append(summary);
      const rows = document.createElement('div'); rows.className = 'iransc-items';
      list.forEach(item => {
        const row = document.createElement('label'); row.className = 'iransc-item' + (item.checked ? ' is-checked' : '') + (item.rule ? ' is-auto' : ' is-manual');
        const input = document.createElement('input'); input.type = 'checkbox'; input.checked = item.checked; input.disabled = !!item.rule;
        const copy = document.createElement('span'); copy.className = 'iransc-item-copy';
        const text = document.createElement('strong'); text.textContent = item.label;
        const hint = document.createElement('small'); hint.textContent = item.hintText;
        const badge = document.createElement('em'); badge.textContent = item.rule ? translated('خودکار', interfaceText.en.auto) : translated('بازبینی شما', interfaceText.en.manual);
        copy.append(text, hint); row.append(input, copy, badge);
        if (!item.rule) input.addEventListener('change', () => {
          manual = input.checked ? Array.from(new Set([...manual, item.id])) : manual.filter(id => id !== item.id);
          syncMeta(); render();
        });
        rows.append(row);
      });
      section.append(rows); groupsNode.append(section);
    });
  }

  keywordInput.addEventListener('input', () => { syncMeta(); render(); });
  root.querySelector('.iransc-expand-all').addEventListener('click', event => {
    const sections = Array.from(groupsNode.querySelectorAll('details'));
    const open = sections.some(section => !section.open);
    sections.forEach(section => { section.open = open; });
    event.currentTarget.textContent = open ? translated('بستن همه بخش‌ها', interfaceText.en.collapse) : translated('باز کردن همه بخش‌ها', interfaceText.en.expand);
  });

  function updateFromEditor() {
    if (syncing) return;
    const editor = window.wp && wp.data && wp.data.select('core/editor');
    if (editor) {
      const meta = editor.getEditedPostAttribute('meta') || {};
      if (Array.isArray(meta._iransc_manual_checks)) manual = meta._iransc_manual_checks.map(Number);
      if (typeof meta._iransc_focus_keyword === 'string' && meta._iransc_focus_keyword !== keywordInput.value) keywordInput.value = meta._iransc_focus_keyword;
    }
    const data = getSnapshot();
    const snapshot = [data.title, data.content, data.excerpt, data.slug, keywordInput.value, manual.join(',')].join('\n');
    if (snapshot !== lastSnapshot) { lastSnapshot = snapshot; render(); }
  }

  try {
    const savedLanguage = window.localStorage.getItem(languageStorageKey);
    if (savedLanguage && ['site', 'fa', 'en'].includes(savedLanguage)) languageSelect.value = savedLanguage;
  } catch (_) {}
  languageSelect.addEventListener('change', () => {
    try { window.localStorage.setItem(languageStorageKey, languageSelect.value); } catch (_) {}
    applyLanguage();
  });
  applyLanguage();
  if (window.wp && wp.data && wp.data.select('core/editor') && wp.data.subscribe) wp.data.subscribe(updateFromEditor);
  else {
    ['#title', '#content', '#excerpt', '#post_name'].forEach(selector => document.querySelector(selector)?.addEventListener('input', render));
    if (window.tinymce) {
      const visualEditor = window.tinymce.get('content');
      if (visualEditor) visualEditor.on('change keyup', render);
    }
  }
})();
