import { i18n } from "@calcom/i18n/next-i18next.config";
import type { GetTokenParams } from "next-auth/jwt";
import { getToken } from "next-auth/jwt";

type ReadonlyHeaders = Awaited<ReturnType<typeof import("next/headers").headers>>;
type ReadonlyRequestCookies = Awaited<ReturnType<typeof import("next/headers").cookies>>;

/**
 * Spanish unless the user picked something else. The visitor's browser is deliberately not
 * consulted: this instance serves one market, so an English-configured browser landing on a
 * booking page should still see Spanish.
 */
export const getLocale = async (
  req:
    | GetTokenParams["req"]
    | {
        cookies: ReadonlyRequestCookies;
        headers: ReadonlyHeaders;
      }
): Promise<string> => {
  const token = await getToken({ req: req as GetTokenParams["req"] });

  return token?.["locale"] || i18n.defaultLocale;
};
