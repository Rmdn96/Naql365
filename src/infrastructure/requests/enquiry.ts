import 'server-only';
import { cache } from 'react';
import { enquiryNotice } from '@/domain/requests/enquiry';
import { getPublicEnv } from '@/infrastructure/config/public-env';
import { guestDatabase } from '@/infrastructure/guest/session';

export const enquiryStatus = cache(async (channel: 'store' | 'transport') => {
  if (!getPublicEnv()) return null;
  const { data, error } = await guestDatabase().rpc('enquiry_intake_status', {
    p_channel: channel,
  });
  const result = enquiryNotice.safeParse(data);
  return !error && result.success ? result.data : null;
});
