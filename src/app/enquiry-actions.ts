'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { z } from 'zod';
import { assertSameOrigin } from '@/application/identity/smoke-auth';
import { appUrl } from '@/infrastructure/config/server-env';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { isLocale } from '@/i18n/config';

export async function closeEnquiry(locale: string, channel: 'store' | 'transport', id: string) {
  assertSameOrigin((await headers()).get('origin'), appUrl().origin);
  if (!isLocale(locale) || !['store', 'transport'].includes(channel))
    throw new Error('Invalid enquiry context');
  const client = await createSupabaseServerClient(true);
  const result = await client.rpc('close_nonbinding_enquiry', {
    p_channel: channel,
    p_id: z.uuid().parse(id),
  });
  if (result.error) throw new Error('Unable to close enquiry');
  revalidatePath(
    channel === 'store' ? `/${locale}/portal/store/orders` : `/${locale}/portal/quotes`,
  );
}
