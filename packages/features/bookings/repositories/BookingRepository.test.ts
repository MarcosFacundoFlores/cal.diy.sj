import type { PrismaClient } from "@calcom/prisma";
import { BookingStatus } from "@calcom/prisma/enums";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookingRepository } from "./BookingRepository";

describe("BookingRepository", () => {
  let repository: BookingRepository;
  let mockPrismaClient: {
    $queryRaw: ReturnType<typeof vi.fn>;
    booking: { findMany: ReturnType<typeof vi.fn> };
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockPrismaClient = {
      $queryRaw: vi.fn(),
      booking: { findMany: vi.fn().mockResolvedValue([]) },
    };

    repository = new BookingRepository(mockPrismaClient as unknown as PrismaClient);
  });

  describe("getTotalBookingDuration", () => {
    it("should return total minutes from the database result", async () => {
      mockPrismaClient.$queryRaw.mockResolvedValue([{ totalMinutes: 120 }]);

      const result = await repository.getTotalBookingDuration({
        eventId: 52,
        startDate: new Date("2026-01-01"),
        endDate: new Date("2026-12-31"),
      });

      expect(result).toBe(120);
      expect(mockPrismaClient.$queryRaw).toHaveBeenCalledTimes(1);
    });

    it("should return 0 when totalMinutes is null", async () => {
      mockPrismaClient.$queryRaw.mockResolvedValue([{ totalMinutes: null }]);

      const result = await repository.getTotalBookingDuration({
        eventId: 52,
        startDate: new Date("2026-01-01"),
        endDate: new Date("2026-12-31"),
      });

      expect(result).toBe(0);
    });

    it("should call query when rescheduleUid is provided", async () => {
      mockPrismaClient.$queryRaw.mockResolvedValue([{ totalMinutes: 90 }]);

      const result = await repository.getTotalBookingDuration({
        eventId: 52,
        startDate: new Date("2026-01-01"),
        endDate: new Date("2026-12-31"),
        rescheduleUid: "existing-booking-uid",
      });

      expect(result).toBe(90);
      expect(mockPrismaClient.$queryRaw).toHaveBeenCalledTimes(1);
    });
  });

  describe("findAllExistingBookingsForEventTypeBetween", () => {
    const findPendingBookingsQuery = () =>
      mockPrismaClient.booking.findMany.mock.calls
        .map(([args]) => args)
        .find((args) => args?.where?.status?.in?.includes(BookingStatus.PENDING));

    const findBookings = () =>
      repository.findAllExistingBookingsForEventTypeBetween({
        eventTypeId: 1,
        startDate: new Date("2026-01-01"),
        endDate: new Date("2026-01-02"),
        userIdAndEmailMap: new Map([[1, "host@example.com"]]),
      });

    it("holds the slot for a booking pending payment, so the same time can't be sold twice", async () => {
      await findBookings();

      expect(findPendingBookingsQuery()?.where?.eventType?.OR).toContainEqual({ price: { gt: 0 } });
    });

    it("still holds the slot for a booking pending host confirmation", async () => {
      await findBookings();

      expect(findPendingBookingsQuery()?.where?.eventType?.OR).toContainEqual({
        requiresConfirmation: true,
        requiresConfirmationWillBlockSlot: true,
      });
    });
  });
});
