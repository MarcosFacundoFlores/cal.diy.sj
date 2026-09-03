import { APP_NAME, FREE_PLAN_EVENT_TYPES_LIMIT } from "@calcom/lib/constants";
import { Icon } from "@calcom/ui/components/icon";
import { _generateMetadata, getTranslate } from "app/_utils";
import Shell from "~/shell/Shell";

const PREMIUM_CONTACT_EMAIL = "facuflores1310@gmail.com";

export const generateMetadata = async () =>
  await _generateMetadata(
    (t) => t("premium_page_title"),
    (t) => t("premium_description"),
    undefined,
    undefined,
    "/premium"
  );

const BENEFIT_KEYS = [
  "premium_benefit_event_types",
  "premium_benefit_payments",
  "premium_benefit_recurring",
  "premium_benefit_banner",
  "premium_benefit_colors",
  "premium_benefit_no_branding",
] as const;

export default async function PremiumPage() {
  const t = await getTranslate();
  const subject = encodeURIComponent(t("premium_email_subject", { appName: APP_NAME }));

  return (
    <Shell heading={t("premium_page_title")} subtitle={t("premium_description")}>
      <div className="border-subtle bg-default rounded-lg border">
        <ul className="divide-subtle divide-y">
          {BENEFIT_KEYS.map((key) => (
            <li className="flex items-start gap-3 p-4" key={key}>
              <Icon name="check" className="text-emphasis mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="text-emphasis font-medium text-sm">{t(`${key}_title`)}</p>
                <p className="text-subtle text-sm">
                  {t(`${key}_body`, { appName: APP_NAME, count: FREE_PLAN_EVENT_TYPES_LIMIT })}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="border-subtle flex flex-col gap-3 border-t p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-emphasis font-medium text-sm">{t("premium_contact_title")}</p>
            <p className="text-subtle text-sm">{t("premium_contact_body")}</p>
          </div>
          {/* A mailto keeps this to zero moving parts - no form, no inbox to build. */}
          <a
            className="bg-brand-default text-brand hover:bg-brand-emphasis shrink-0 rounded-md px-4 py-2 text-center font-medium text-sm"
            href={`mailto:${PREMIUM_CONTACT_EMAIL}?subject=${subject}`}>
            {t("premium_contact_cta")}
          </a>
        </div>
      </div>
    </Shell>
  );
}
