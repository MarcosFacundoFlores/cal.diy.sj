import { BookingRepository } from "@calcom/features/bookings/repositories/BookingRepository";
import tasker from "@calcom/features/tasker";
import { UNPAID_BOOKING_HOLD_MINUTES } from "@calcom/lib/constants";
import logger from "@calcom/lib/logger";
import { safeStringify } from "@calcom/lib/safeStringify";
import prisma from "@calcom/prisma";
import { z } from "zod";

const log = logger.getSubLogger({ prefix: ["expireUnpaidBooking"] });

// Runs a little after the checkout link expires, so a payment approved in the last minute has
// time to reach the webhook before the booking is cancelled.
const GRACE_MINUTES = 5;

export const expireUnpaidBookingPayloadSchema = z.object({ bookingId: z.number() });

export async function scheduleUnpaidBookingExpiry(booking: { id: number; uid: string }) {
  const scheduledAt = new Date(Date.now() + (UNPAID_BOOKING_HOLD_MINUTES + GRACE_MINUTES) * 60_000);
  try {
    await tasker.create("expireUnpaidBooking", { bookingId: booking.id }, { scheduledAt, referenceUid: booking.uid });
  } catch (error) {
    // The booking still works; it just holds its slot until its start time.
    log.error(`Could not schedule the seña expiry for booking ${booking.id}`, safeStringify(error));
  }
}

export async function expireUnpaidBooking(payload: string): Promise<void> {
  const { bookingId } = expireUnpaidBookingPayloadSchema.parse(JSON.parse(payload));
  await new BookingRepository(prisma).cancelIfPendingAndUnpaid({
    id: bookingId,
    cancellationReason: "La seña no se pagó a tiempo",
  });
}
