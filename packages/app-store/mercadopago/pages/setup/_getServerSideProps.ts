import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { WEBAPP_URL } from "@calcom/lib/constants";
import type { GetServerSidePropsContext } from "next";
import { getMercadoPagoAppKeys } from "../../lib/getMercadoPagoAppKeys";
import MercadoPago from "../../lib/MercadoPago";

export const getServerSideProps = async (ctx: GetServerSidePropsContext) => {
  const notFound = { notFound: true } as const;
  if (typeof ctx.params?.slug !== "string") return notFound;

  const session = await getServerSession({ req: ctx.req });

  if (!session?.user?.id) {
    return {
      redirect: {
        destination: "/auth/login",
        permanent: false,
      },
    };
  }

  try {
    const { client_id, client_secret } = await getMercadoPagoAppKeys();
    const mercadoPagoClient = new MercadoPago({ clientId: client_id, clientSecret: client_secret });
    const url = mercadoPagoClient.getOAuthUrl(String(session.user.id));

    return {
      redirect: {
        destination: url,
        permanent: false,
      },
    };
  } catch (error) {
    console.error("MercadoPago setup redirect failed:", error);
    return {
      redirect: {
        destination: `${WEBAPP_URL}/apps/installed/payment?error=mercadopago_oauth_failed`,
        permanent: false,
      },
    };
  }
};
