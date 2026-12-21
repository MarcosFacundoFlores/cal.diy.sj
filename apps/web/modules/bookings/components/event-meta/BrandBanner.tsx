import { APP_NAME, LOGO, LOGO_DARK } from "@calcom/lib/constants";

/**
 * Sits above the booking card, full width. A PAID host brands it with their own logo and
 * business name; everyone else gets ours, which is what makes it worth paying for.
 *
 * Logos are only constrained by height so square and landscape marks both fit without the
 * host having to crop anything.
 */
export const BrandBanner = ({
  brandName,
  brandLogoUrl,
}: {
  brandName?: string | null;
  brandLogoUrl?: string | null;
}) => {
  // Falling back to our logo only when the host has set no branding at all - pairing it with
  // someone else's business name would read as though we were their provider.
  const showOwnLogo = !brandLogoUrl && !brandName;

  return (
    <div className="mb-3 flex items-center gap-3 px-1" data-testid="booking-brand-banner">
      {showOwnLogo ? (
        // LOGO is the white wordmark and LOGO_DARK the near-black one, so each needs the
        // background it was drawn for - a single img would be invisible in one theme.
        <>
          {/* biome-ignore lint/performance/noImgElement: static wordmark, sized by CSS */}
          <img src={LOGO_DARK} alt={APP_NAME} className="block h-5 w-auto dark:hidden" />
          {/* biome-ignore lint/performance/noImgElement: static wordmark, sized by CSS */}
          <img src={LOGO} alt={APP_NAME} className="hidden h-5 w-auto dark:block" />
        </>
      ) : (
        brandLogoUrl && (
          // biome-ignore lint/performance/noImgElement: logo is a user-uploaded URL of unknown size
          <img
            src={brandLogoUrl}
            alt={brandName || APP_NAME}
            className="max-h-14 w-auto max-w-[240px] object-contain"
          />
        )
      )}
      {brandName && (
        <span className="text-emphasis truncate font-semibold text-xl leading-tight">{brandName}</span>
      )}
    </div>
  );
};
