import {
  COMPANY_NAME,
  SUPPORT_MAIL_ADDRESS,
  WEBSITE_PRIVACY_POLICY_URL,
  WEBSITE_TERMS_URL,
} from "@calcom/lib/constants";
import { Logo } from "@calcom/ui/components/logo";
import type { TFunction } from "i18next";
import Link from "next/link";
import type { ReactNode } from "react";

const LINK_CLASS = "text-emphasis underline underline-offset-4 hover:no-underline";

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className={LINK_CLASS} href={href}>
      {children}
    </a>
  );
}

export function PublicPage({ t, children }: { t: TFunction; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-default text-default">
      <header className="mx-auto w-full max-w-2xl px-6 py-8">
        <Link href="/">
          <Logo />
        </Link>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 pb-20">{children}</main>
      <footer className="border-subtle border-t">
        <div className="mx-auto flex w-full max-w-2xl flex-wrap gap-x-6 gap-y-3 px-6 py-8 text-sm">
          <span>{COMPANY_NAME}</span>
          <TextLink href={WEBSITE_PRIVACY_POLICY_URL}>{t("privacy_policy")}</TextLink>
          <TextLink href={WEBSITE_TERMS_URL}>{t("terms_of_service")}</TextLink>
          <TextLink href={`mailto:${SUPPORT_MAIL_ADDRESS}`}>{SUPPORT_MAIL_ADDRESS}</TextLink>
        </div>
      </footer>
    </div>
  );
}

/** Legal texts are written only in Spanish: a translation would be a second version to keep binding. */
export function LegalDocument({
  t,
  title,
  updatedAt,
  children,
}: {
  t: TFunction;
  title: string;
  updatedAt: string;
  children: ReactNode;
}) {
  return (
    <PublicPage t={t}>
      <article className="text-base leading-relaxed" lang="es">
        <h1 className="text-balance font-cal text-3xl text-emphasis sm:text-4xl">{title}</h1>
        <p className="mt-3 text-sm">Última actualización: {updatedAt}</p>
        {children}
      </article>
    </PublicPage>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10 space-y-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
      <h2 className="font-semibold text-emphasis text-xl">{title}</h2>
      {children}
    </section>
  );
}
