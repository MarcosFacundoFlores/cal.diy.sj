import { getConnectedApps } from "@calcom/app-store/_utils/getConnectedApps";
import { prisma } from "@calcom/prisma";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";
import type { TIntegrationsInputSchema } from "./integrations.schema";

type IntegrationsOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TIntegrationsInputSchema;
};

export const integrationsHandler = async ({ ctx, input }: IntegrationsOptions) => {
  const user = ctx.user;
  const connectedApps = await getConnectedApps({ user, input, prisma });

  // Charging for bookings is a paid-plan perk, so don't offer payment apps on the event
  // type at all for FREE users - the update handler rejects a price from them anyway, and
  // a disabled-looking card they can fill in is worse than no card. Only scoped to the
  // event type tab: the installed-apps page must still list them so a downgraded user can
  // disconnect an account they connected while on PAID.
  if (input.extendsFeature !== "EventType") return connectedApps;

  const { plan } = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { plan: true },
  });
  if (plan === "PAID") return connectedApps;

  return {
    ...connectedApps,
    items: connectedApps.items.filter((app) => !app.categories.includes("payment")),
  };
};
