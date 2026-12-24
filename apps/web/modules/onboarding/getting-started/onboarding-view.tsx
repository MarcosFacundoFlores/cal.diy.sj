"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { OnboardingCard } from "../components/OnboardingCard";
import { OnboardingLayout } from "../components/OnboardingLayout";
import { useOnboardingStore } from "../store/onboarding-store";

type OnboardingViewProps = {
  userEmail: string;
};

// Team and Organization plans were removed from this fork (no onboarding
// pages or backend for them exist anymore) - personal is the only plan,
// so there's nothing to pick. Skip straight to personal onboarding instead
// of showing a one-option picker.
export const OnboardingView = ({ userEmail }: OnboardingViewProps) => {
  const router = useRouter();
  const { t } = useLocale();
  const { setSelectedPlan, resetOnboardingPreservingPlan } = useOnboardingStore();
  const [, startTransition] = useTransition();

  useEffect(() => {
    resetOnboardingPreservingPlan();
    setSelectedPlan("personal");
    startTransition(() => {
      router.push("/onboarding/personal/settings");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <OnboardingLayout userEmail={userEmail}>
      <OnboardingCard title={t("loading")} subtitle="" />
    </OnboardingLayout>
  );
};
