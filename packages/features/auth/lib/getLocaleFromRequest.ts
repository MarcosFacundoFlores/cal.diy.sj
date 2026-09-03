import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import type { GetServerSidePropsContext, NextApiRequest } from "next";

const { i18n } = require("@calcom/i18n/next-i18next.config");

/** Spanish unless the user picked something else - see getLocale. */
export async function getLocaleFromRequest(
  req: NextApiRequest | GetServerSidePropsContext["req"]
): Promise<string> {
  const session = await getServerSession({ req });

  return session?.user?.locale || i18n.defaultLocale;
}
