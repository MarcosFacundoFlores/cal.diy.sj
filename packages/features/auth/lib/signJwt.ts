import { WEBSITE_URL } from "@calcom/lib/constants";
import { jwtVerify, SignJWT } from "jose";

const signJwt = async (payload: { email: string }) => {
  const secret = new TextEncoder().encode(process.env.CALENDSO_ENCRYPTION_KEY);
  return (
    new SignJWT(payload)
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(payload.email)
      .setIssuedAt()
      .setIssuer(WEBSITE_URL)
      .setAudience(`${WEBSITE_URL}/auth/login`)
      // The token travels back with the 2FA code, so it has to outlive finding the phone and a retry or two.
      .setExpirationTime("10m")
      .sign(secret)
  );
};

/** Returns the email the identity provider vouched for. Throws if the token is forged or expired. */
export const verifyTotpLoginToken = async (token: string): Promise<string> => {
  const secret = new TextEncoder().encode(process.env.CALENDSO_ENCRYPTION_KEY);
  const { payload } = await jwtVerify(token, secret, {
    issuer: WEBSITE_URL,
    audience: `${WEBSITE_URL}/auth/login`,
    algorithms: ["HS256"],
  });
  if (typeof payload.email !== "string") throw new Error("2FA login token has no email");
  return payload.email;
};

export default signJwt;
