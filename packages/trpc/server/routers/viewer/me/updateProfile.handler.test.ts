import { DEFAULT_DARK_BRAND_COLOR, DEFAULT_LIGHT_BRAND_COLOR } from "@calcom/lib/constants";
import { describe, expect, it } from "vitest";
import { getPaidOnlyBrandingChange } from "./updateProfile.handler";

describe("getPaidOnlyBrandingChange", () => {
  it("returns null when the update touches no branding field", () => {
    expect(getPaidOnlyBrandingChange({})).toBeNull();
  });

  it("flags hiding the branding", () => {
    expect(getPaidOnlyBrandingChange({ hideBranding: true })).toBe("hideBranding");
  });

  it("allows turning the branding back on, so a downgraded user isn't stuck with it", () => {
    expect(getPaidOnlyBrandingChange({ hideBranding: false })).toBeNull();
  });

  it("flags a non-default light brand color", () => {
    expect(getPaidOnlyBrandingChange({ brandColor: "#ff0000" })).toBe("brandColors");
  });

  it("flags a non-default dark brand color", () => {
    expect(getPaidOnlyBrandingChange({ darkBrandColor: "#ff0000" })).toBe("brandColors");
  });

  it("allows resetting both colors to the defaults", () => {
    expect(
      getPaidOnlyBrandingChange({
        brandColor: DEFAULT_LIGHT_BRAND_COLOR,
        darkBrandColor: DEFAULT_DARK_BRAND_COLOR,
      })
    ).toBeNull();
  });

  it("still flags a custom dark color when the light one is reset to default", () => {
    expect(
      getPaidOnlyBrandingChange({ brandColor: DEFAULT_LIGHT_BRAND_COLOR, darkBrandColor: "#123456" })
    ).toBe("brandColors");
  });

  it("prefers the hideBranding reason when both are requested at once", () => {
    expect(getPaidOnlyBrandingChange({ hideBranding: true, brandColor: "#ff0000" })).toBe("hideBranding");
  });

  it("ignores Prisma field-update objects rather than treating them as a custom color", () => {
    expect(getPaidOnlyBrandingChange({ brandColor: { set: "#ff0000" } })).toBeNull();
  });

  it("flags setting a banner business name", () => {
    expect(getPaidOnlyBrandingChange({}, { brandName: "Clínica San Juan" })).toBe("brandBanner");
  });

  it("flags uploading a banner logo", () => {
    expect(getPaidOnlyBrandingChange({}, { brandLogoUrl: "data:image/png;base64,abc" })).toBe("brandBanner");
  });

  it("allows resending the banner already saved, which other forms do with the whole metadata", () => {
    const saved = { brandName: "Clínica San Juan", brandLogoUrl: "/api/avatar/abc.png" };
    expect(getPaidOnlyBrandingChange({}, { ...saved }, saved)).toBeNull();
  });

  it("still flags changing a saved business name", () => {
    expect(getPaidOnlyBrandingChange({}, { brandName: "Otra" }, { brandName: "Clínica San Juan" })).toBe(
      "brandBanner"
    );
  });

  it("allows clearing the banner, so a downgraded user can remove it", () => {
    expect(getPaidOnlyBrandingChange({}, { brandName: "", brandLogoUrl: "" })).toBeNull();
  });
});
