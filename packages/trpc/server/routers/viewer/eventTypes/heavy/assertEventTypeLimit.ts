import { EventTypeRepository } from "@calcom/features/eventtypes/repositories/eventTypeRepository";
import { FREE_PLAN_EVENT_TYPES_LIMIT } from "@calcom/lib/constants";
import type { PrismaClient } from "@calcom/prisma";
import { TRPCError } from "@trpc/server";

/**
 * Every path that adds a personal event type must call this, otherwise it is a way around the
 * FREE plan cap. Team event types aren't owned by a single user, so callers skip it for those.
 *
 * ponytail: count-then-create isn't atomic, so a scripted burst of parallel requests can overshoot
 * the cap. Take a per-user advisory lock around the create if anyone actually abuses it.
 */
export const assertEventTypeLimit = async (prisma: PrismaClient, userId: number) => {
  const { plan } = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { plan: true } });
  if (plan === "PAID") return;

  const eventTypeCount = await new EventTypeRepository(prisma).countByUserId({ userId });
  if (eventTypeCount < FREE_PLAN_EVENT_TYPES_LIMIT) return;

  throw new TRPCError({
    code: "FORBIDDEN",
    message: `El plan gratuito permite solo ${FREE_PLAN_EVENT_TYPES_LIMIT} tipo(s) de evento. Pasate a Premium para crear más.`,
  });
};
