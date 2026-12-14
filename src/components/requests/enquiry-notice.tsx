import type { Locale } from '@/i18n/config';
import type { EnquiryNotice } from '@/domain/requests/enquiry';
import { marketContact } from '@/domain/markets/public-contact';

export function EnquiryPrivacyNotice({
  locale,
  notice,
}: {
  locale: Locale;
  notice: EnquiryNotice;
}) {
  const ar = locale === 'ar';
  return (
    <div className="stack">
      <p>
        {ar
          ? 'يدير محمد رمضان نشاط نقل 365 قيد التأسيس. تُستخدم بيانات هذا النموذج للرد على استفسارك وتقدير السعر فقط. تُحفظ في Supabase في فرانكفورت بألمانيا، ويطّلع عليها الموظفون المخولون. تُحذف الاستفسارات المغلقة بعد 30 يومًا من قاعدة التشغيل. قد تستمر النسخ الاحتياطية لدورة الحفظ المعتمدة. لا تُسجّل المكالمات. للاستفسار عن بياناتك أو طلب تصحيحها أو حذفها أو سحب موافقتك، اتصل على '
          : 'Mohamed Ramadan operates Naql365, a business in formation. We use these details only to respond and prepare a non-binding estimate. They are stored with Supabase in Frankfurt, Germany, and accessed by authorized staff. Closed enquiries are deleted from the live database after 30 days. Backups may retain data for the approved backup cycle. Calls are not recorded. For access, correction, erasure or to withdraw consent, call '}
        <a href={'tel:+' + marketContact.EG.destination}>
          <bdi>{marketContact.EG.display}</bdi>
        </a>
        {ar ? '، أو قدّم شكوى إلى ' : ', or complain to the '}
        <a href="https://pdpc.gov.eg/en/laws-regulations">
          {ar ? 'مركز حماية البيانات الشخصية' : 'Egyptian Personal Data Protection Center'}
        </a>
        .
      </p>
      {notice.consentRequired && (
        <label>
          <input type="checkbox" name="consent" required />
          {ar
            ? 'أوافق على معالجة بيانات استفساري ونقلها إلى ألمانيا للرد وإعداد عرض سعر غير ملزم.'
            : 'I consent to processing my enquiry and transferring it to Germany to receive a response and non-binding estimate.'}
        </label>
      )}
    </div>
  );
}
