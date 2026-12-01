import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUserIdWithApiKey } from '$lib/server/auth';
import { getDaysOffBetween } from '$lib/server/db';
import { MONTH_RE, toIsoDate } from '$lib/time';

/** Days off taken from overtime in a month. */
export const GET: RequestHandler = async (event) => {
	const userId = await requireUserIdWithApiKey(event, 'hours:read');
	const month = event.url.searchParams.get('month');

	if (!month || !MONTH_RE.test(month)) {
		return json(
			{
				data: null,
				error: {
					code: 'VALIDATION_ERROR',
					message: 'Expected query param month in YYYY-MM format.'
				}
			},
			{ status: 400 }
		);
	}

	const [year, monthNumber] = month.split('-').map(Number);
	const lastDay = toIsoDate(new Date(year, monthNumber, 0));

	return json({
		data: { month, daysOff: getDaysOffBetween(userId, `${month}-01`, lastDay) },
		error: null
	});
};
