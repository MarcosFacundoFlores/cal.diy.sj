import { APP_NAME, WEBSITE_PRIVACY_POLICY_URL } from "@calcom/lib/constants";
import type { TFunction } from "i18next";
import Link from "next/link";
import { PublicPage, TextLink } from "./PublicPage";

const FEATURE_KEYS = ["home_free_slots", "home_deposit", "home_reminders"] as const;

/** Google rejects an OAuth app whose home page is only a login, so this one says what the app does. */
export function HomePage({ t }: { t: TFunction }) {
  return (
    <PublicPage t={t}>
      <h1 className="mt-8 text-balance font-cal text-4xl text-emphasis sm:mt-16 sm:text-5xl">
        {t("home_title")}
      </h1>
      <p className="mt-5 text-lg leading-relaxed">{t("home_description", { appName: APP_NAME })}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          className="rounded-md bg-brand-default px-5 py-2.5 font-medium text-brand hover:bg-brand-emphasis"
          href="/signup">
          {t("home_create_account")}
        </Link>
        <Link
          className="rounded-md border border-default px-5 py-2.5 font-medium text-emphasis hover:bg-subtle"
          href="/auth/login">
          {t("sign_in")}
        </Link>
      </div>

      <dl className="mt-16 divide-y divide-subtle border-subtle border-y">
        {FEATURE_KEYS.map((key) => (
          <div className="py-5" key={key}>
            <dt className="font-semibold text-emphasis">{t(`${key}_title`)}</dt>
            <dd className="mt-1 leading-relaxed">{t(`${key}_body`)}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-12">
        <h2 className="font-semibold text-emphasis text-xl">{t("home_google_title")}</h2>
        <p className="mt-3 leading-relaxed">{t("home_google_body")}</p>
        <p className="mt-3">
          <TextLink href={WEBSITE_PRIVACY_POLICY_URL}>{t("home_read_privacy_policy")}</TextLink>
        </p>
      </section>
    </PublicPage>
  );
}
