"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { userMetadata as userMetadataSchema } from "@calcom/prisma/zod-utils";
import type { RouterOutputs } from "@calcom/trpc/react";
import { trpc } from "@calcom/trpc/react";
import { Button } from "@calcom/ui/components/button";
import { TextField } from "@calcom/ui/components/form";
import { showToast } from "@calcom/ui/components/toast";
import { revalidateSettingsAppearance } from "app/(use-page-wrapper)/settings/(settings-layout)/my-account/appearance/actions";
import { useRef, useState } from "react";

/** Base64 inflates by ~33% and the whole payload rides a tRPC mutation, so keep the source small. */
const MAX_LOGO_BYTES = 4 * 1024 * 1024;

/**
 * Lets a paid host brand the top of their booking page with their own logo and business
 * name. Both live in User.metadata, so no schema change was needed for this.
 */
export const BrandBannerSection = ({
  user,
  hasPaidPlan,
}: {
  user: RouterOutputs["viewer"]["me"]["get"];
  hasPaidPlan: boolean;
}) => {
  const { t } = useLocale();
  const utils = trpc.useUtils();
  const savedMetadata = userMetadataSchema.parse(user.metadata ?? {});

  const [brandName, setBrandName] = useState(savedMetadata?.brandName ?? "");
  const [brandLogoUrl, setBrandLogoUrl] = useState(savedMetadata?.brandLogoUrl ?? "");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Deliberately not the shared ImageUploader: that one crops to a square for avatars, which
  // mangles a wide wordmark. A logo is uploaded already shaped the way its owner wants it.
  const handleLogoFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Let the same file be picked again after a remove.
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast(t("invalid_image_file"), "error");
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      showToast(t("image_too_large"), "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setBrandLogoUrl(String(reader.result));
    reader.onerror = () => showToast(t("invalid_image_file"), "error");
    reader.readAsDataURL(file);
  };

  const mutation = trpc.viewer.me.updateProfile.useMutation({
    onSuccess: async () => {
      await utils.viewer.me.invalidate();
      revalidateSettingsAppearance();
      showToast(t("settings_updated_successfully"), "success");
    },
    onError: (error) => {
      showToast(error.message || t("error_updating_settings"), "error");
    },
  });

  const isDirty =
    brandName !== (savedMetadata?.brandName ?? "") || brandLogoUrl !== (savedMetadata?.brandLogoUrl ?? "");

  return (
    <div className="border-subtle mt-6 rounded-lg border">
      <div className="p-6">
        <h2 className="text-emphasis font-semibold text-base">{t("booking_page_banner")}</h2>
        <p className="text-default mt-1 text-sm">{t("booking_page_banner_description")}</p>

        <div className="mt-6 flex items-center gap-4">
          {brandLogoUrl ? (
            // biome-ignore lint/performance/noImgElement: user-uploaded logo of unknown dimensions
            <img
              src={brandLogoUrl}
              alt={brandName || t("booking_page_banner")}
              className="border-subtle max-h-12 w-auto max-w-[180px] rounded border object-contain p-1"
            />
          ) : (
            <div className="border-subtle text-subtle flex h-12 w-[180px] items-center justify-center rounded border border-dashed text-xs">
              {t("no_logo_uploaded")}
            </div>
          )}

          <div className="flex gap-2">
            <input
              ref={fileInputRef}
              id="brand-logo-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleLogoFile}
            />
            <Button color="secondary" disabled={!hasPaidPlan} onClick={() => fileInputRef.current?.click()}>
              {t("upload_logo")}
            </Button>
            {brandLogoUrl && hasPaidPlan && (
              <Button color="minimal" onClick={() => setBrandLogoUrl("")}>
                {t("remove")}
              </Button>
            )}
          </div>
        </div>

        <div className="mt-6">
          <TextField
            name="brandName"
            label={t("brand_name")}
            placeholder={t("brand_name_placeholder")}
            value={brandName}
            maxLength={60}
            disabled={!hasPaidPlan}
            onChange={(e) => setBrandName(e.target.value)}
          />
        </div>
      </div>

      <div className="border-subtle flex justify-end border-t px-6 py-4">
        <Button
          color="primary"
          loading={mutation.isPending}
          disabled={!hasPaidPlan || !isDirty || mutation.isPending}
          onClick={() =>
            mutation.mutate({
              metadata: { ...savedMetadata, brandName, brandLogoUrl },
            })
          }>
          {t("update")}
        </Button>
      </div>
    </div>
  );
};
