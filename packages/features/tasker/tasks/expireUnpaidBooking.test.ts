import { beforeEach, describe, expect, it, vi } from "vitest";

const { create, cancelIfPendingAndUnpaid } = vi.hoisted(() => ({
  create: vi.fn(),
  cancelIfPendingAndUnpaid: vi.fn(),
}));
vi.mock("@calcom/features/tasker", () => ({ default: { create } }));
vi.mock("@calcom/features/bookings/repositories/BookingRepository", () => ({
  BookingRepository: vi.fn(function () {
    return { cancelIfPendingAndUnpaid };
  }),
}));

import { toMercadoPagoDate } from "@calcom/app-store/mercadopago/lib/MercadoPago";
import { expireUnpaidBooking, scheduleUnpaidBookingExpiry } from "./expireUnpaidBooking";

const NOW = new Date("2026-12-21T12:00:00Z").getTime();

describe("unpaid seña expiry", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ now: NOW });
  });

  it("checks the booking after the checkout link has expired, not before", async () => {
    await scheduleUnpaidBookingExpiry({ id: 7, uid: "u" });

    const { scheduledAt } = create.mock.calls[0][2];
    expect(scheduledAt.getTime() - NOW).toBe(35 * 60_000);
  });

  it("cancels the booking only through the pending-and-unpaid guard", async () => {
    await expireUnpaidBooking(JSON.stringify({ bookingId: 7 }));

    expect(cancelIfPendingAndUnpaid).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }));
  });

  it("sends MercadoPago the expiry in Argentina time with an explicit offset", () => {
    expect(toMercadoPagoDate(NOW)).toBe("2026-12-21T09:00:00.000-03:00");
  });
});
