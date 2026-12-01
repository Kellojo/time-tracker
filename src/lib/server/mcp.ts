/**
 * The MCP server exposing time tracking to AI clients. A fresh server is built per request
 * (stateless Streamable HTTP), bound to the authenticated principal; only the tools the
 * principal's scopes allow are listed.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import type { Principal } from '$lib/server/auth';
import {
	getTimerStatus,
	removeDayOff,
	removeOfficeDay,
	setDayMinutes,
	setDayOff,
	setOfficeDay,
	startTimer,
	stopTimer
} from '$lib/server/db';
import {
	getDaySummary,
	getMonthSummary,
	getOvertimeBalance,
	getWeekSummary,
	getYearSummary
} from '$lib/server/tracker';
import type { Scope } from '$lib/scopes';
import {
	DAILY_TARGET_MINUTES,
	MONTH_RE,
	formatTimeOff,
	formatClock,
	formatMinutes,
	formatSignedMinutes,
	isWeekend,
	parseIsoDate,
	todayIso
} from '$lib/time';

const SERVER_INFO = { name: 'time-tracker', version: __VERSION__ || '0.0.0' };

const INSTRUCTIONS = `Time Tracker records how many minutes a person worked per calendar day, plus a live timer and office days.
Days are local dates in YYYY-MM-DD format; "today" is the server's local date (get_timer_status returns it).
The daily target is ${DAILY_TARGET_MINUTES / 60} hours on weekdays; balances show time worked beyond that target (weekend time counts fully).
A weekday with nothing tracked is neutral (vacation, holiday, sick) unless it is time is taken off from overtime (set_day_off), which subtracts the time taken off from the balance.
Use set_day_hours to correct or backfill a day; it replaces that day's total rather than adding to it.`;

const dateSchema = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/)
	.refine((value) => parseIsoDate(value) !== null, 'Not a valid calendar date')
	.describe('A date in YYYY-MM-DD format.');

function result(text: string, structured: Record<string, unknown>): CallToolResult {
	return { content: [{ type: 'text', text }], structuredContent: structured };
}

/** ` (half day off)` for list lines, or '' when the day isn't (partly) off. */
function offLabel(daysOff: Array<{ day: string; minutes: number }>, day: string) {
	const off = daysOff.find((d) => d.day === day);
	return off ? ` (${formatTimeOff(off.minutes).toLowerCase()} off)` : '';
}

function failure(text: string): CallToolResult {
	return { content: [{ type: 'text', text }], isError: true };
}

export function createMcpServer(principal: Principal) {
	const server = new McpServer(SERVER_INFO, { instructions: INSTRUCTIONS });
	const { userId } = principal;
	const can = (scope: Scope) => principal.scopes.includes(scope);

	if (can('hours:read')) {
		server.registerTool(
			'get_timer_status',
			{
				title: 'Get timer status',
				description: "Whether the live timer is running, for how long, and today's tracked total.",
				annotations: { readOnlyHint: true }
			},
			async () => {
				const timer = getTimerStatus(userId);
				const today = getDaySummary(userId, todayIso());
				const text = timer.isRunning
					? `Timer running for ${formatClock(timer.elapsedSeconds)}. Today (${today.day}): ${formatMinutes(today.totalMinutesEffective)} tracked.`
					: `Timer stopped. Today (${today.day}): ${formatMinutes(today.totalMinutesEffective)} tracked.`;
				return result(text, { ...timer, today });
			}
		);

		server.registerTool(
			'get_day',
			{
				title: 'Get a day',
				description: 'Tracked time and office status for one day.',
				inputSchema: { date: dateSchema.optional().describe('Defaults to today.') },
				annotations: { readOnlyHint: true }
			},
			async ({ date }) => {
				const day = getDaySummary(userId, date ?? todayIso());
				const off = day.dayOffMinutes
					? `, ${formatTimeOff(day.dayOffMinutes).toLowerCase()} off from overtime`
					: '';
				const text = `${day.day}: ${formatMinutes(day.totalMinutesEffective)} tracked${day.officeDay ? ', office day' : ''}${off}.`;
				return result(text, day);
			}
		);

		server.registerTool(
			'get_week',
			{
				title: 'Get a week',
				description:
					'Per-day tracked time for the Monday–Sunday week containing a date, with the week total and overtime balance.',
				inputSchema: {
					date: dateSchema.optional().describe('Any day in the week. Defaults to today.')
				},
				annotations: { readOnlyHint: true }
			},
			async ({ date }) => {
				const week = getWeekSummary(userId, date ? parseIsoDate(date)! : new Date());
				const lines = week.days.map(
					(d) =>
						`- ${d.day}: ${formatMinutes(d.totalMinutesEffective)}${week.officeDays.includes(d.day) ? ' (office)' : ''}${offLabel(week.daysOff, d.day)}`
				);
				const text = [
					`Week ${week.weekStart} to ${week.weekEnd}: ${formatMinutes(week.weekTotalMinutesEffective)} total, balance ${formatSignedMinutes(week.weekBalanceMinutes)}.`,
					...lines
				].join('\n');
				return result(text, week);
			}
		);

		server.registerTool(
			'get_month',
			{
				title: 'Get a month',
				description: 'Tracked days, office days, total and overtime balance for a calendar month.',
				inputSchema: {
					month: z
						.string()
						.regex(MONTH_RE)
						.optional()
						.describe('Month in YYYY-MM format. Defaults to the current month.')
				},
				annotations: { readOnlyHint: true }
			},
			async ({ month }) => {
				const [year, monthNumber] = (month ?? todayIso().slice(0, 7)).split('-').map(Number);
				const summary = getMonthSummary(userId, year, monthNumber - 1);
				const lines = summary.days.map(
					(d) =>
						`- ${d.day}: ${formatMinutes(d.totalMinutesEffective)}${summary.officeDays.includes(d.day) ? ' (office)' : ''}${offLabel(summary.daysOff, d.day)}`
				);
				const tracked = summary.days.filter((d) => d.totalMinutesEffective > 0).length;
				const text = [
					`${summary.month}: ${summary.totalHuman} over ${tracked} tracked days, ${summary.officeDaysCount} office days, ${summary.daysOff.length} days off, balance ${formatSignedMinutes(summary.balanceMinutes)}.`,
					...lines
				].join('\n');
				return result(text, summary);
			}
		);

		server.registerTool(
			'get_year',
			{
				title: 'Get a year',
				description: 'Total tracked time and office days for a calendar year.',
				inputSchema: {
					year: z.number().int().min(2000).max(2100).optional().describe('Defaults to this year.')
				},
				annotations: { readOnlyHint: true }
			},
			async ({ year }) => {
				const summary = getYearSummary(userId, year ?? new Date().getFullYear());
				const text = `${summary.year}: ${formatMinutes(summary.yearTotalMinutesEffective)} tracked, ${summary.officeDaysCount} office days, ${summary.daysOff.length} days off.`;
				return result(text, summary);
			}
		);

		server.registerTool(
			'get_overtime_balance',
			{
				title: 'Get overtime balance',
				description:
					'All-time overtime balance up to today, and what is left after planned days off.',
				annotations: { readOnlyHint: true }
			},
			async () => {
				const balance = getOvertimeBalance(userId);
				const planned = balance.plannedDaysOff.length
					? ` After planned time off (${balance.plannedDaysOff.map((d) => `${d.day}: ${formatTimeOff(d.minutes).toLowerCase()}`).join(', ')}): ${balance.balanceAfterPlannedHuman}.`
					: '';
				return result(`Overtime balance: ${balance.balanceHuman}.${planned}`, balance);
			}
		);
	}

	if (can('timer:start')) {
		server.registerTool(
			'start_timer',
			{
				title: 'Start timer',
				description: 'Start the live timer. Its time is booked on the day it is stopped.',
				annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true }
			},
			async () => {
				const started = startTimer(userId);
				if (!started.started) return failure('The timer is already running.');
				return result('Timer started.', { started: true });
			}
		);
	}

	if (can('timer:stop')) {
		server.registerTool(
			'stop_timer',
			{
				title: 'Stop timer',
				description: "Stop the live timer and add the elapsed minutes to a day's total.",
				inputSchema: {
					date: dateSchema.optional().describe('Day to book the time on. Defaults to today.')
				},
				annotations: { readOnlyHint: false, destructiveHint: false }
			},
			async ({ date }) => {
				const stopped = stopTimer(userId, date ?? todayIso());
				if (!stopped.stopped) return failure('The timer is not running.');
				return result(
					`Timer stopped: added ${formatMinutes(stopped.addedMinutes)}, day total is now ${formatMinutes(stopped.totalMinutes)}.`,
					stopped
				);
			}
		);
	}

	if (can('hours:write')) {
		server.registerTool(
			'set_day_hours',
			{
				title: 'Set hours for a day',
				description:
					"Replace a day's tracked total. Use 0 to clear a day. Does not affect a running timer.",
				inputSchema: {
					date: dateSchema,
					minutes: z
						.number()
						.int()
						.min(0)
						.max(24 * 60)
						.describe('Total minutes worked that day.')
				},
				annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true }
			},
			async ({ date, minutes }) => {
				const totalMinutes = setDayMinutes(userId, date, minutes);
				return result(`${date} set to ${formatMinutes(totalMinutes)}.`, {
					day: date,
					totalMinutes
				});
			}
		);
	}

	if (can('office:write')) {
		server.registerTool(
			'set_office_day',
			{
				title: 'Set office day',
				description: 'Mark a day as worked from the office, or unmark it.',
				inputSchema: {
					date: dateSchema.optional().describe('Defaults to today.'),
					office: z.boolean().default(true).describe('true to mark, false to unmark.')
				},
				annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true }
			},
			async ({ date, office }) => {
				const day = date ?? todayIso();
				if (office && !setOfficeDay(userId, day)) {
					return failure(`${day} is a day off. Cancel the day off first.`);
				}
				if (!office) removeOfficeDay(userId, day);
				return result(`${day} ${office ? 'marked' : 'unmarked'} as office day.`, {
					day,
					officeDay: office
				});
			}
		);
	}

	if (can('time-off:write')) {
		server.registerTool(
			'set_day_off',
			{
				title: 'Set day off',
				description:
					"Take a weekday off paid from the overtime balance, or cancel it. A full day takes the whole daily target off the balance; pass minutes for part of a day (e.g. 240 for a half day), which also lowers that day's target. Not for vacation or public holidays: leave those days empty.",
				inputSchema: {
					date: dateSchema,
					dayOff: z.boolean().default(true).describe('true to take time off, false to cancel.'),
					minutes: z
						.number()
						.int()
						.min(1)
						.max(DAILY_TARGET_MINUTES)
						.default(DAILY_TARGET_MINUTES)
						.describe('How much of the day to take off. Defaults to a full day.')
				},
				annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true }
			},
			async ({ date, dayOff, minutes }) => {
				if (dayOff) {
					if (isWeekend(parseIsoDate(date)!)) {
						return failure('Days off can only be taken on weekdays.');
					}
					if (!setDayOff(userId, date, minutes)) {
						return failure(`${date} is an office day. Unmark it first.`);
					}
				} else {
					removeDayOff(userId, date);
				}
				const balance = getOvertimeBalance(userId);
				return result(
					`${date}: ${dayOff ? `${formatTimeOff(minutes).toLowerCase()} off` : 'time off cancelled'}. Overtime balance after planned time off: ${balance.balanceAfterPlannedHuman}.`,
					{ day: date, dayOff, minutes: dayOff ? minutes : 0, balance }
				);
			}
		);
	}

	return server;
}
