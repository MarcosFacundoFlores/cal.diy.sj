import prisma from "@calcom/prisma";

export const PAID_PLAN_REQUIRED = "Cobrar por las reservas es una función premium. Actualizá tu plan para conectar MercadoPago.";

/**
 * Charging for bookings is a paid-plan perk, so a FREE user must not be able to connect a
 * MercadoPago account at all - otherwise it shows up under installed apps and looks broken
 * when it can't be attached to an event type.
 */
export const isFreePlan = async (userId: number): Promise<boolean> => {
  const { plan } = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { plan: true } });
  return plan !== "PAID";
};
