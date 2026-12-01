import { json, type RequestHandler } from '@sveltejs/kit';
import { requireUserIdWithApiKey } from '$lib/server/auth';
import { getOvertimeBalance } from '$lib/server/tracker';
import { parseIsoDate } from '$lib/time';

/**
 * All-time overtime balance and the planned days off that will spend it.
 * `?today=YYYY-MM-DD` lets a client use its own local date (defaults to the server's).
 */
export const GET: RequestHandler = async (event) => {
	const userId = await requireUserIdWithApiKey(event, 'hours:read');
	const today = event.url.searchParams.get('today');

	if (today !== null && !parseIsoDate(today)) {
		return json(
			{
				data: null,
				error: { code: 'VALIDATION_ERROR', message: 'today must be in YYYY-MM-DD format.' }
			},
			{ status: 400 }
		);
	}

	return json({ data: getOvertimeBalance(userId, today ?? undefined), error: null });
};
