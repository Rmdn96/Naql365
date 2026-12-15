import type { Locale } from './config';

export const packingBoxesPath = '/packing-boxes';

export const packingBoxes = {
  ar: {
    title: 'كراتين نقل العفش في القاهرة والجيزة | نقل 365',
    description:
      'قارن مقاسات كراتين نقل العفش واختر كراتين للكتب أو الملابس أو الزجاج. تصفّح المقاسات واسأل عن السعر والتوصيل في القاهرة والجيزة.',
    heading: 'كراتين نقل العفش في القاهرة والجيزة',
    link: 'دليل اختيار كراتين نقل العفش',
    introduction:
      'اختيار الكرتونة يبدأ من وزن الأغراض وليس حجمها فقط. تعرّف على المقاس المناسب لكل نوع، ثم قارن أبعاد الكراتين في الكتالوج قبل طلب عرض السعر.',
    choose: 'أي كرتونة تناسب أغراضك؟',
    tips: [
      [
        'الكتب والأغراض الثقيلة',
        'قسّم الوزن على كراتين أصغر. كرتونة صغيرة ممتلئة بالكتب أسهل في الحمل من كرتونة كبيرة بنفس المحتوى.',
      ],
      [
        'الملابس والمفروشات',
        'خصص الكراتين الأكبر للأغراض الخفيفة التي تأخذ مساحة، مثل الملابس والبطاطين.',
      ],
      [
        'الزجاج والأطباق',
        'غلّف القطع كل واحدة على حدة. املأ الفراغات بمادة حماية حتى لا تتحرك القطع داخل الكرتونة.',
      ],
    ],
    products: 'قارن المقاسات في الكتالوج',
    browse: 'تصفّح قسم الكراتين',
    transport: 'خدمات نقل وتغليف الأثاث',
    quote: 'كيف تعرف السعر والتكلفة؟',
    quoteDescription:
      'اختر الأصناف والكميات، وبعدها استخدم واتساب للاستفسار من السلة. نؤكد السعر والتوفر ورسوم التوصيل حسب المنطقة قبل تأكيد الطلب.',
  },
  en: {
    title: 'Moving Boxes in Cairo & Giza | Naql365',
    description:
      'Compare moving box sizes for books, clothing and glassware. Browse the catalogue and ask for a delivery quote in Cairo and Giza.',
    heading: 'Moving boxes in Cairo and Giza',
    link: 'Moving box size guide',
    introduction:
      'Choose a box based on weight as well as size. See what works for each type of item, then compare box dimensions in the catalogue before requesting a quote.',
    choose: 'Which box fits what you are packing?',
    tips: [
      [
        'Books and heavy items',
        'Spread the weight across smaller boxes. A small box of books is easier to carry than a large one packed with the same load.',
      ],
      [
        'Clothing and bedding',
        'Use larger boxes for lightweight items that take up space, such as clothes and blankets.',
      ],
      [
        'Glassware and plates',
        'Wrap each piece individually. Fill empty space with protective material so the contents cannot shift inside the box.',
      ],
    ],
    products: 'Compare sizes in the catalogue',
    browse: 'Browse moving boxes',
    transport: 'Furniture moving and packing services',
    quote: 'How do you get a quote?',
    quoteDescription:
      'Choose your items and quantities, then use WhatsApp from your cart to ask for a quote. We confirm prices, availability and delivery charges for your area before you confirm.',
  },
} satisfies Record<
  Locale,
  {
    title: string;
    description: string;
    heading: string;
    link: string;
    introduction: string;
    choose: string;
    tips: [string, string][];
    products: string;
    browse: string;
    transport: string;
    quote: string;
    quoteDescription: string;
  }
>;
