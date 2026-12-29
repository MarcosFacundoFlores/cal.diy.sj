import { Readable } from "node:stream";
import type { NextApiRequest, NextApiResponse } from "next";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetPayment = vi.fn();
const mockMercadoPagoConstructor = vi.fn();

vi.mock("@calcom/app-store/mercadopago/lib/MercadoPago", () => ({
  default: class {
    constructor(opts: unknown) {
      mockMercadoPagoConstructor(opts);
    }
    getPayment = mockGetPayment;
  },
}));

vi.mock("@calcom/app-store/mercadopago/lib/getMercadoPagoAppKeys", () => ({
  getMercadoPagoAppKeys: vi.fn().mockResolvedValue({ client_id: "id", client_secret: "secret" }),
}));

const mockPaymentFindFirst = vi.fn();
const mockPaymentUpdate = vi.fn();
const mockCredentialFindFirst = vi.fn();

vi.mock("@calcom/prisma", () => ({
  default: {
    payment: {
      findFirst: mockPaymentFindFirst,
      update: mockPaymentUpdate,
    },
    credential: {
      findFirst: mockCredentialFindFirst,
    },
  },
}));

const mockHandlePaymentSuccess = vi.fn();

vi.mock("@calcom/app-store/_utils/payments/handlePaymentSuccess", () => ({
  handlePaymentSuccess: mockHandlePaymentSuccess,
}));

const { default: handler } = await import("../webhook");

const SELLER_ID = 44444;

const sellerKey = {
  access_token: "APP_USR-seller",
  token_type: "Bearer",
  expires_in: 15552000,
  scope: "offline_access read write",
  user_id: SELLER_ID,
  refresh_token: "TG-seller",
  public_key: "APP_USR-public",
  expires_at: Date.now() + 15552000_000,
};

// Copied from MercadoPago's webhook docs: numeric user_id and a date with an offset.
const notification = {
  id: 12345,
  live_mode: true,
  type: "payment",
  date_created: "2015-03-25T10:04:58.396-04:00",
  user_id: SELLER_ID,
  api_version: "v1",
  action: "payment.created",
  data: { id: "999999999" },
};

const approvedPayment = {
  id: 999999999,
  status: "approved",
  external_reference: "payment-uid-1",
  collector_id: SELLER_ID,
};

const storedPayment = {
  id: 5,
  bookingId: 10,
  success: false,
  data: { preference: { collector_id: SELLER_ID } },
};

const notify = async (body: unknown) => {
  const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), {
    method: "POST",
    headers: {},
  }) as unknown as NextApiRequest;
  const send = vi.fn();
  const status = vi.fn().mockReturnValue({ send });
  await handler(req, { status } as unknown as NextApiResponse);
  return status.mock.calls[0]?.[0];
};

describe("MercadoPago webhook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCredentialFindFirst.mockResolvedValue({ key: sellerKey });
    mockGetPayment.mockResolvedValue(approvedPayment);
    mockPaymentFindFirst.mockResolvedValue(storedPayment);
    mockPaymentUpdate.mockResolvedValue({});
    mockHandlePaymentSuccess.mockResolvedValue(undefined);
  });

  it("confirms the booking, reading the payment with the seller's token", async () => {
    await notify(notification);

    expect(mockCredentialFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { appId: "mercadopago", key: { path: ["user_id"], equals: SELLER_ID } },
      })
    );
    expect(mockMercadoPagoConstructor).toHaveBeenCalledWith(
      expect.objectContaining({ userCredentials: { key: sellerKey } })
    );
    expect(mockHandlePaymentSuccess).toHaveBeenCalledWith(
      expect.objectContaining({ paymentId: 5, bookingId: 10, appSlug: "mercadopago" })
    );
  });

  it("does not confirm the booking when the payment is not approved", async () => {
    mockGetPayment.mockResolvedValue({ ...approvedPayment, status: "rejected" });

    expect(await notify(notification)).toBe(200);
    expect(mockHandlePaymentSuccess).not.toHaveBeenCalled();
  });

  it("does not confirm the booking with a payment collected by another seller", async () => {
    mockGetPayment.mockResolvedValue({ ...approvedPayment, collector_id: 666 });

    expect(await notify({ ...notification, user_id: 666 })).toBe(200);
    expect(mockHandlePaymentSuccess).not.toHaveBeenCalled();
  });

  it("ignores a repeated notification for a payment already processed", async () => {
    mockPaymentFindFirst.mockResolvedValue({ ...storedPayment, success: true });

    expect(await notify(notification)).toBe(200);
    expect(mockHandlePaymentSuccess).not.toHaveBeenCalled();
  });

  it("asks MercadoPago to retry when the payment can't be read", async () => {
    mockGetPayment.mockRejectedValue(new Error("unauthorized"));

    expect(await notify(notification)).toBe(500);
  });

  it("rejects a payment id that isn't a number", async () => {
    expect(await notify({ ...notification, data: { id: "../users/me" } })).toBe(200);
    expect(mockGetPayment).not.toHaveBeenCalled();
  });
});
