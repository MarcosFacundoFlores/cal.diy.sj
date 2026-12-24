import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetPayment = vi.fn();

vi.mock("@calcom/app-store/mercadopago/lib/MercadoPago", () => ({
  default: class {
    getPayment = mockGetPayment;
  },
}));

vi.mock("@calcom/app-store/mercadopago/lib/getMercadoPagoAppKeys", () => ({
  getMercadoPagoAppKeys: vi.fn().mockResolvedValue({ client_id: "id", client_secret: "secret" }),
}));

const mockPaymentFindFirst = vi.fn();
const mockPaymentUpdate = vi.fn();

vi.mock("@calcom/prisma", () => ({
  default: {
    payment: {
      findFirst: mockPaymentFindFirst,
      update: mockPaymentUpdate,
    },
  },
}));

const mockHandlePaymentSuccess = vi.fn();

vi.mock("@calcom/app-store/_utils/payments/handlePaymentSuccess", () => ({
  handlePaymentSuccess: mockHandlePaymentSuccess,
}));

const { handleMercadoPagoPaymentSuccess } = await import("../webhook");

const basePayload = {
  action: "payment.created" as const,
  api_version: "v1",
  data: { id: "999" },
  date_created: new Date().toISOString(),
  id: 1,
  live_mode: true,
  type: "payment" as const,
  user_id: "1",
};

describe("handleMercadoPagoPaymentSuccess", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHandlePaymentSuccess.mockResolvedValue(undefined);
  });

  it("does not confirm the booking when the MercadoPago payment is not approved", async () => {
    mockGetPayment.mockResolvedValue({
      id: 999,
      status: "rejected",
      external_reference: "payment-uid-1",
    });

    await expect(handleMercadoPagoPaymentSuccess(basePayload)).rejects.toMatchObject({
      statusCode: 200,
    });

    expect(mockPaymentFindFirst).not.toHaveBeenCalled();
    expect(mockHandlePaymentSuccess).not.toHaveBeenCalled();
  });

  it("confirms the booking once the MercadoPago payment is approved", async () => {
    mockGetPayment.mockResolvedValue({
      id: 999,
      status: "approved",
      external_reference: "payment-uid-1",
    });
    mockPaymentFindFirst.mockResolvedValue({ id: 5, bookingId: 10, data: {} });
    mockPaymentUpdate.mockResolvedValue({});

    await handleMercadoPagoPaymentSuccess(basePayload);

    expect(mockHandlePaymentSuccess).toHaveBeenCalledWith(
      expect.objectContaining({ paymentId: 5, bookingId: 10, appSlug: "mercadopago" })
    );
  });
});
