import { z } from 'zod';

export const enquiryNoticeVersion = '2026-11-enquiry-v1';
export const enquiryNotice = z.object({
  version: z.literal(enquiryNoticeVersion),
  consentRequired: z.boolean(),
});
export type EnquiryNotice = z.infer<typeof enquiryNotice>;
export const noticeReceipt = {
  notice_version: z.literal(enquiryNoticeVersion),
  consent: z.boolean(),
};
export const enquiryPhone = z
  .string()
  .trim()
  .regex(/^\+?[0-9]{8,15}$/);
export const transportEnquiry = z.strictObject({
  request_id: z.uuidv4(),
  first_name: z.string().trim().min(1).max(80),
  phone: enquiryPhone,
  service_id: z.uuid(),
  pickup_id: z.uuid(),
  delivery_id: z.uuid(),
  preferred_date: z.iso.date(),
  description: z.string().trim().min(1).max(600),
  ...noticeReceipt,
});
export const transportEnquiryQueue = z.array(
  z.object({
    id: z.uuid(),
    reference: z.string(),
    created_at: z.string(),
    first_name: z.string(),
    phone: z.string(),
    description: z.string(),
    preferred_date: z.iso.date(),
    service_ar: z.string(),
    service_en: z.string(),
    pickup_ar: z.string(),
    pickup_en: z.string(),
    delivery_ar: z.string(),
    delivery_en: z.string(),
  }),
);
