import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireUserIdWithApiKey } from '$lib/server/auth';
import { removeDayOff, setDayOff } from '$lib/server/db';
import { DAILY_TARGET_MINUTES, isWeekend, parseIsoDate } from '$lib/time';

function failure(status: number, code: string, message: string) {
	return json({ data: null, error: { code, message } }, { status });
}

/**
 * Takes a weekday off, paid from the overtime balance.
 * Body `{ minutes }` (optional, default a full day) takes only part of it, e.g. 240 for half.
 */
export const PUT: RequestHandler = async (event) => {
	const userId = await requireUserIdWithApiKey(event, 'time-off:write');
	const day = event.params.date;
	const date = parseIsoDate(day);

	if (!date) return failure(400, 'VALIDATION_ERROR', 'Date must be in YYYY-MM-DD format.');
	if (isWeekend(date)) {
		return failure(400, 'VALIDATION_ERROR', 'Days off can only be taken on weekdays.');
	}
	const body = await event.request.json().catch(() => ({}));
	const minutes = body?.minutes === undefined ? DAILY_TARGET_MINUTES : Number(body.minutes);
	if (!Number.isInteger(minutes) || minutes < 1 || minutes > DAILY_TARGET_MINUTES) {
		return failure(
			400,
			'VALIDATION_ERROR',
			`minutes must be a whole number from 1 to ${DAILY_TARGET_MINUTES}.`
		);
	}
	if (!setDayOff(userId, day, minutes)) {
		return failure(409, 'CONFLICT', 'This day is an office day. Unmark it first.');
	}

	return json({ data: { day, dayOff: true, minutes }, error: null });
};

export const DELETE: RequestHandler = async (event) => {
	const userId = await requireUserIdWithApiKey(event, 'time-off:write');
	const day = event.params.date;

	if (!parseIsoDate(day)) {
		return failure(400, 'VALIDATION_ERROR', 'Date must be in YYYY-MM-DD format.');
	}

	removeDayOff(userId, day);

	return json({ data: { day, dayOff: false }, error: null });
};
