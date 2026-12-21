import { beforeEach, describe, expect, it, vi } from "vitest";

const { create, getBooking, sendAttendeeReminderEmails } = vi.hoisted(() => ({
  create: vi.fn(),
  getBooking: vi.fn(),
  sendAttendeeReminderEmails: vi.fn(),
}));
vi.mock("@calcom/features/tasker", () => ({ default: { create } }));
vi.mock("@calcom/features/bookings/lib/payment/getBooking", () => ({ getBooking }));
vi.mock("@calcom/emails/email-manager", () => ({ sendAttendeeReminderEmails }));

import { scheduleBookingReminders, sendBookingReminder } from "./sendBookingReminder";

const HOUR = 60 * 60_000;
const NOW = new Date("2026-12-21T12:00:00Z").getTime();

describe("booking reminders", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ now: NOW });
  });

  it("schedules one reminder a day before and one an hour before", async () => {
    const startTime = new Date(NOW + 48 * HOUR);
    await scheduleBookingReminders({ id: 1, uid: "u", startTime });

    const scheduled = create.mock.calls.map(([, , options]) => options.scheduledAt.getTime());
    expect(scheduled).toEqual([startTime.getTime() - 24 * HOUR, startTime.getTime() - HOUR]);
  });

  it("skips reminders whose time already passed", async () => {
    await scheduleBookingReminders({ id: 1, uid: "u", startTime: new Date(NOW + 5 * HOUR) });

    expect(create).toHaveBeenCalledOnce();
  });

  const run = (booking: { status: string; startTime: Date; paid?: boolean }, startTime = booking.startTime) => {
    getBooking.mockResolvedValue({ booking: { ...booking, metadata: {} }, evt: {}, eventType: {} });
    return sendBookingReminder(JSON.stringify({ bookingId: 1, startTime: startTime.toISOString() }));
  };

  it("emails the attendees of a booking that is still on", async () => {
    await run({ status: "ACCEPTED", startTime: new Date(NOW + HOUR) });

    expect(sendAttendeeReminderEmails).toHaveBeenCalledOnce();
  });

  it("repeats the seña rules to a booker who paid one", async () => {
    await run({ status: "ACCEPTED", startTime: new Date(NOW + HOUR), paid: true });

    expect(sendAttendeeReminderEmails.mock.calls[0][2]).toBe(true);
  });

  it("stays quiet for a cancelled booking", async () => {
    await run({ status: "CANCELLED", startTime: new Date(NOW + HOUR) });

    expect(sendAttendeeReminderEmails).not.toHaveBeenCalled();
  });

  it("stays quiet when the booking moved to another time", async () => {
    await run({ status: "ACCEPTED", startTime: new Date(NOW + 3 * HOUR) }, new Date(NOW + HOUR));

    expect(sendAttendeeReminderEmails).not.toHaveBeenCalled();
  });
});
