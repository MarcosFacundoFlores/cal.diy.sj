import { ErrorCode } from "@calcom/features/auth/lib/ErrorCode";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Login from "./login-view";

const { signIn, push } = vi.hoisted(() => ({ signIn: vi.fn(), push: vi.fn() }));

vi.mock("next-auth/react", () => ({ signIn }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@calcom/lib/hooks/useCompatSearchParams", () => ({
  useCompatSearchParams: () => new URLSearchParams("totp=signed-token"),
}));
vi.mock("@calcom/lib/hooks/useLocale", () => ({ useLocale: () => ({ t: (key: string) => key }) }));
vi.mock("@calcom/web/modules/auth/hooks/useLastUsed", () => ({
  LastUsed: () => null,
  useLastUsed: () => [undefined, vi.fn()],
}));
vi.mock("@calcom/web/components/AddToHomescreen", () => ({ default: () => null }));

const renderAfterGoogle = () =>
  render(
    <Login csrfToken="csrf" isGoogleLoginEnabled isOutlookLoginEnabled={false} totpEmail="ana@example.com" />
  );

const typeCode = () =>
  "123456".split("").forEach((digit, i) => {
    const input = document.querySelector(`input[name="2fa${i + 1}"]`);
    if (!input) throw new Error(`2FA digit ${i + 1} is not on screen`);
    fireEvent.change(input, { target: { value: digit } });
  });

describe("Login with Google and 2FA", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends the code together with the signed token", async () => {
    signIn.mockResolvedValue({ ok: true });
    renderAfterGoogle();

    typeCode();
    fireEvent.click(screen.getByRole("button", { name: "submit" }));

    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(signIn).toHaveBeenCalledWith(
      "credentials",
      expect.objectContaining({ totpCode: "123456", totpToken: "signed-token" })
    );
  });

  it("says so when the sign in expired", async () => {
    signIn.mockResolvedValue({ error: ErrorCode.TwoFactorLoginExpired });
    renderAfterGoogle();

    typeCode();
    fireEvent.click(screen.getByRole("button", { name: "submit" }));

    expect(await screen.findByText("2fa_login_expired")).toBeInTheDocument();
  });

  it("offers a backup code too", async () => {
    signIn.mockResolvedValue({ ok: true });
    renderAfterGoogle();

    fireEvent.click(screen.getByRole("button", { name: "lost_access" }));
    fireEvent.change(screen.getByPlaceholderText("XXXXX-XXXXX"), { target: { value: "abcde-12345" } });
    fireEvent.click(screen.getByRole("button", { name: "submit" }));

    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(signIn).toHaveBeenCalledWith(
      "credentials",
      expect.objectContaining({ backupCode: "abcde-12345", totpToken: "signed-token" })
    );
  });
});
