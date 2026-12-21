import { sendAttendeeReminderEmails } from "@calcom/emails/email-manager";
import { getBooking } from "@calcom/features/bookings/lib/payment/getBooking";
import tasker from "@calcom/features/tasker";
import logger from "@calcom/lib/logger";
import { safeStringify } from "@calcom/lib/safeStringify";
import { BookingStatus } from "@calcom/prisma/enums";
import { bookingMetadataSchema } from "@calcom/prisma/zod-utils";
import { z } from "zod";

const log = logger.getSubLogger({ prefix: ["sendBookingReminder"] });

const REMINDER_MINUTES_BEFORE = [24 * 60, 60];

export const sendBookingReminderPayloadSchema = z.object({
  bookingId: z.number(),
  startTime: z.string(),
});

/**
 * Google keeps each guest's reminders private to that guest, so we can't make the attendee's own
 * calendar ping them. An email at fixed offsets is the reminder we can actually guarantee.
 */
export async function scheduleBookingReminders(booking: { id: number; uid: string; startTime: Date }) {
  const startTime = booking.startTime.toISOString();
  const reminderTimes = REMINDER_MINUTES_BEFORE.map(
    (minutes) => new Date(booking.startTime.getTime() - minutes * 60_000)
  ).filter((scheduledAt) => scheduledAt.getTime() > Date.now());

  try {
    await Promise.all(
      reminderTimes.map((scheduledAt) =>
        tasker.create(
          "sendBookingReminder",
          { bookingId: booking.id, startTime },
          { scheduledAt, referenceUid: booking.uid }
        )
      )
    );
  } catch (error) {
    // A missing reminder must never fail the booking it belongs to.
    log.error(`Could not schedule reminders for booking ${booking.id}`, safeStringify(error));
  }
}

export async function sendBookingReminder(payload: string): Promise<void> {
  const { bookingId, startTime } = sendBookingReminderPayloadSchema.parse(JSON.parse(payload));
  const { booking, evt, eventType } = await getBooking(bookingId);

  // Cancelling or rescheduling doesn't delete these tasks, so a stale one just does nothing.
  // ponytail: a seated booking moved as a whole keeps its id and loses its reminders; reschedule
  // them in the seat move if that case shows up.
  if (booking.status !== BookingStatus.ACCEPTED) return;
  if (booking.startTime.toISOString() !== startTime) return;
  if (booking.startTime.getTime() < Date.now()) return;

  const videoCallUrl = bookingMetadataSchema.safeParse(booking.metadata).data?.videoCallUrl;
  if (videoCallUrl) evt.location = videoCallUrl;

  await sendAttendeeReminderEmails(evt, eventType.metadata, booking.paid);
}
