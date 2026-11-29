import type { Locale } from '@/i18n/config';

const services = [
  [
    'Household furniture moving',
    'home',
    'نسّق نقل أثاث المنزل حسب القطع المطلوب تجهيزها.',
    'Coordinate transport for the furniture you need to pack and move.',
  ],
  [
    'Office and business moving',
    'office',
    'نسّق نقل المكاتب والمعدات والمستندات وفق مواعيد العمل.',
    'Plan a move for desks, equipment and files around your team’s schedule.',
  ],
  [
    'Appliance moving',
    'appliances',
    'حدّد أنواع الأجهزة وأحجامها لمراجعة طريقة التغليف والنقل.',
    'Share the appliance types and sizes so the provider can assess handling.',
  ],
  [
    'Moving belongings and boxes',
    'boxes',
    'نسّق نقل الكراتين والأغراض حسب الكمية والمسار.',
    'Arrange transport for cartons and belongings based on the load and route.',
  ],
  [
    'Packing and wrapping',
    'packing',
    'اطلب تجهيز الأثاث والأغراض القابلة للكسر بمواد تغليف مناسبة.',
    'Ask about materials and protection for furniture and fragile belongings.',
  ],
  [
    'Furniture disassembly and assembly',
    'assembly',
    'حدّد القطع التي تحتاج إلى فك وتركيب لتأكيد الإمكانية والتكلفة.',
    'Identify pieces that need disassembly or reassembly so feasibility and cost can be confirmed.',
  ],
] as const;
export const transportServices = services.map(([name, image, ar, en]) => ({ name, image, ar, en }));

const ar = {
  title: 'نقل أثاث في القاهرة والجيزة وتغليف العفش | نقل 365',
  description:
    'نسّق نقل العفش والأثاث والمكاتب في القاهرة والجيزة، وتعرّف على تغليف الأثاث وفكّه وتركيبه ومستلزمات النقل مع نقل 365.',
  heading: 'نقل أثاثك أصبح أسهل مع نقل 365',
  intro:
    'نساعدك في تنسيق نقل وتغليف أثاثك وأغراضك داخل القاهرة والجيزة، من خلال مقدمي خدمات النقل المتخصصين.',
  quote: 'اطلب عرض سعر',
  enquire: 'استفسر عن عرض سعر',
  explore: 'استكشف خدماتنا',
  whatsapp: 'تواصل عبر واتساب',
  call: 'اتصل للاستفسار',
  image: 'صورة توضيحية',
  services: 'خدمات النقل والتغليف',
  unavailable: 'توافر الخدمات ومناطق التغطية يخضع للمراجعة.',
  why: 'لماذا تختار نقل 365؟',
  benefits: [
    'تنسيق الخدمة حسب احتياجاتك',
    'عرض سعر حسب تفاصيل النقل',
    'مستلزمات التعبئة والتغليف من المتجر',
    'مراجعة التكلفة قبل تأكيد التنفيذ',
    'تواصل مباشر مع خدمة العملاء',
  ],
  stepsTitle: 'كيف تعمل الخدمة؟',
  steps: [
    'تحديد احتياجات النقل',
    'مراجعة التفاصيل',
    'إعداد عرض السعر',
    'تأكيد الخدمة',
    'تنسيق التنفيذ والمتابعة',
  ],
  coverage: 'مناطق التغطية',
  coverageNote: 'نراجع ملاءمة الخدمة لمنطقتي الاستلام والتسليم ونؤكد التوفر قبل تحديد الموعد.',
  shop: 'جهّز نفسك للنقل',
  shopText: 'اختر الكراتين ومواد الحماية واللصق أو ابدأ بباقة للتغليف.',
  browse: 'تصفّح مستلزمات التغليف',
  cart: 'عرض السلة',
  faqTitle: 'الأسئلة الشائعة',
  faq: [
    [
      'كيف تُحسب تكلفة النقل؟',
      'يراجع الفريق المسار وحجم الأغراض والخدمات المطلوبة ثم يجهّز عرضًا مخصصًا بعد تأكيد التوفر.',
    ],
    [
      'ما مناطق التغطية؟',
      'راجع مناطق التغطية أعلى الصفحة. نُراجع منطقة الاستلام والتسليم لكل خدمة.',
    ],
    [
      'هل تتوفر خدمة تغليف الأثاث؟',
      'يمكن الاستفسار عن التعبئة والتغليف. نحدد المواد المناسبة بعد مراجعة الأغراض.',
    ],
    [
      'هل يمكن فك وتركيب الأثاث؟',
      'أخبرنا بنوع القطع المطلوب تجهيزها حتى يؤكد مقدم الخدمة الإمكانية.',
    ],
    [
      'كيف يُؤكد موعد النقل؟',
      'نراجع الموعد المطلوب مع مقدم الخدمة ونؤكده بعد الاتفاق على التفاصيل.',
    ],
    [
      'كيف أطلب عرض سعر؟',
      'اختر الخدمة وانتقل إلى قسم الاستفسار. تكفي معلومات عامة عن الخدمة والمنطقتين للاستفسار الأولي.',
    ],
    [
      'كيف أختار مستلزمات التغليف؟',
      'تصفّح المتجر وأضف الأصناف والكميات إلى السلة. تُؤكد المواصفات والتوفر والتكلفة قبل أي اتفاق.',
    ],
  ],
  next: 'تواصل بشأن خدمة النقل',
  open: 'أرسل استفسارًا غير ملزم للمراجعة.',
  closed:
    'للاستفسار العام يكفي ذكر الخدمة ومنطقتي الاستلام والتسليم. لا ترسل عناوين تفصيلية أو بيانات دفع أو مستندات. الإرسال الإلكتروني والحجز والتحصيل مغلقة حاليًا.',
  track: 'متابعة طلب سابق',
  selected: 'الخدمة المختارة',
  heroAlt: 'عاملان يجهزان أريكة وكراتين للنقل',
};
const en: typeof ar = {
  title: 'Furniture Moving in Cairo & Giza and Packing | Naql365',
  description:
    'Coordinate furniture, office and appliance moving in Cairo and Giza. Explore furniture packing, assembly and moving supplies with Naql365.',
  heading: 'Moving your furniture is easier with Naql365',
  intro:
    'We help coordinate furniture moving and packing in Cairo and Giza through specialist transport providers.',
  quote: 'Request a quote',
  enquire: 'Ask about a quote',
  explore: 'Explore services',
  whatsapp: 'Contact on WhatsApp',
  call: 'Call for information',
  image: 'Illustrative image',
  services: 'Moving and packing services',
  unavailable: 'Services and coverage are subject to review.',
  why: 'Why choose Naql365?',
  benefits: [
    'Coordination around your moving needs',
    'Quotes based on your move',
    'Packing supplies from the store',
    'Costs reviewed before you confirm',
    'Direct access to customer service',
  ],
  stepsTitle: 'How it works',
  steps: [
    'Tell us what you are moving',
    'Review the details',
    'Prepare a quote',
    'Confirm the service',
    'Coordinate and follow up',
  ],
  coverage: 'Areas we cover',
  coverageNote:
    'We check pickup and delivery coverage for your service and confirm availability before scheduling.',
  shop: 'Get ready for your move',
  shopText: 'Choose cartons, protective wrap and tape, or start with a packing kit.',
  browse: 'Browse packing supplies',
  cart: 'View cart',
  faqTitle: 'Frequently asked questions',
  faq: [
    [
      'What affects the cost of a move?',
      'We review the route, size of the load and services you need, then prepare a tailored quote once availability is confirmed.',
    ],
    [
      'What areas do you cover?',
      'See the areas above. We review pickup and delivery coverage for each service.',
    ],
    [
      'Can you coordinate furniture packing?',
      'Ask about packing and wrapping. We suggest materials once we review what needs protection.',
    ],
    [
      'Can furniture be disassembled and reassembled?',
      'Tell us which pieces need work so the provider can confirm what is feasible.',
    ],
    [
      'How is the moving date confirmed?',
      'We check your preferred date with the provider and confirm it after the details have been agreed.',
    ],
    [
      'How do I ask for a quote?',
      'Choose a service and open the enquiry section. A general enquiry only needs the service and the two areas.',
    ],
    [
      'How do I choose packing supplies?',
      'Browse the store and add items and quantities to your cart. Specifications, availability and costs are confirmed before any agreement.',
    ],
  ],
  next: 'Enquire about a move',
  open: 'Send a non-binding enquiry for review.',
  closed:
    'For general enquiries, share only the service and pickup and delivery areas. Keep street addresses, payment details and documents out of messages. Online submissions, bookings and payments are currently closed.',
  track: 'Track an existing request',
  selected: 'Selected service',
  heroAlt: 'Two movers prepare a sofa and cartons for transport',
};

export const transportCopy: Record<Locale, typeof ar> = { ar, en };
