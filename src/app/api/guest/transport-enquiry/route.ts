import { z } from 'zod';
import { AppError } from '@/domain/shared/errors';
import { transportEnquiry } from '@/domain/requests/enquiry';
import { apiResult, checkOrigin, readJson } from '@/infrastructure/requests/http';
import { enquiryStatus } from '@/infrastructure/requests/enquiry';
import { guestDatabase, guestDatabaseError } from '@/infrastructure/guest/session';

export async function POST(request: Request) {
  return apiResult(async () => {
    checkOrigin(request);
    if (!(await enquiryStatus('transport'))) throw new AppError('forbidden', 'Intake closed');
    const { request_id, ...payload } = transportEnquiry.parse(await readJson(request));
    const { data, error } = await guestDatabase().rpc('submit_transport_enquiry', {
      p_request: request_id,
      p_payload: payload,
    });
    if (error?.code === 'P4091') throw new AppError('request_changed', 'Request changed');
    if (error) guestDatabaseError(error.code);
    return {
      reference: z
        .string()
        .regex(/^T-[a-f0-9]{32}$/)
        .parse(data),
    };
  }, 201);
}
