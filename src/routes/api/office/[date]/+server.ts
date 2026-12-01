import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUserIdWithApiKey } from '$lib/server/auth';
import { setOfficeDay, removeOfficeDay } from '$lib/server/db';
import { parseIsoDate } from '$lib/time';

export const PUT: RequestHandler = async (event) => {
	const userId = await requireUserIdWithApiKey(event, 'office:write');
	const day = event.params.date;

	if (!parseIsoDate(day)) {
		return json(
			{
				data: null,
				error: {
					code: 'VALIDATION_ERROR',
					message: 'Date must be in YYYY-MM-DD format.'
				}
			},
			{ status: 400 }
		);
	}

	if (!setOfficeDay(userId, day)) {
		return json(
			{
				data: null,
				error: { code: 'CONFLICT', message: 'This day is a day off. Cancel the day off first.' }
			},
			{ status: 409 }
		);
	}

	return json({
		data: { day, officeDay: true },
		error: null
	});
};

export const DELETE: RequestHandler = async (event) => {
	const userId = await requireUserIdWithApiKey(event, 'office:write');
	const day = event.params.date;

	if (!parseIsoDate(day)) {
		return json(
			{
				data: null,
				error: {
					code: 'VALIDATION_ERROR',
					message: 'Date must be in YYYY-MM-DD format.'
				}
			},
			{ status: 400 }
		);
	}

	removeOfficeDay(userId, day);

	return json({
		data: { day, officeDay: false },
		error: null
	});
};
