import { handlePaymentSuccess } from "@calcom/app-store/_utils/payments/handlePaymentSuccess";
import { getMercadoPagoAppKeys } from "@calcom/app-store/mercadopago/lib/getMercadoPagoAppKeys";
import MercadoPago from "@calcom/app-store/mercadopago/lib/MercadoPago";
import { mercadoPagoCredentialSchema } from "@calcom/app-store/mercadopago/lib/mercadoPagoCredentialSchema";
import { IS_PRODUCTION } from "@calcom/lib/constants";
import { getErrorFromUnknown } from "@calcom/lib/errors";
import { HttpError as HttpCode } from "@calcom/lib/http-error";
import { distributedTracing } from "@calcom/lib/tracing/factory";
import prisma from "@calcom/prisma";
import type { Prisma } from "@calcom/prisma/client";
import type { NextApiRequest, NextApiResponse } from "next";
import getRawBody from "raw-body";
import * as z from "zod";
import appConfig from "../config.json";

export const config = {
  api: {
    bodyParser: false,
  },
};

export async function handleMercadoPagoPaymentSuccess(payload: z.infer<typeof eventSchema>) {
  const credential = await prisma.credential.findFirst({
    where: { appId: appConfig.slug, key: { path: ["user_id"], equals: payload.user_id } },
    orderBy: { id: "desc" },
    select: { key: true },
  });
  if (!credential)
    throw new HttpCode({
      statusCode: 200,
      message: `No credential for MercadoPago account ${payload.user_id}`,
    });

  const { client_id, client_secret } = await getMercadoPagoAppKeys();

  // The payment belongs to the seller's account, so only the seller's own token can read it.
  const mercadoPago = new MercadoPago({
    clientId: client_id,
    clientSecret: client_secret,
    userCredentials: { key: mercadoPagoCredentialSchema.parse(credential.key) },
  });
  const mercadoPagoPayment = await mercadoPago.getPayment(payload.data.id);

  if (!mercadoPagoPayment) throw new HttpCode({ statusCode: 204, message: "No payment found" });
  if (!mercadoPagoPayment.external_reference)
    throw new HttpCode({ statusCode: 204, message: "Payment without `external_reference` found" });

  // MercadoPago creates a Payment record even for declined/pending attempts, so a
  // `payment.created`/`payment.updated` event does not by itself mean the money was
  // collected. Only "approved" should confirm the booking; other statuses (pending,
  // in_process, rejected, cancelled, authorized) just ack the webhook and wait for a
  // later update.
  if (mercadoPagoPayment.status !== "approved") {
    throw new HttpCode({
      statusCode: 200,
      message: `MercadoPago payment ${mercadoPagoPayment.id} has status "${mercadoPagoPayment.status}", booking not confirmed yet`,
    });
  }

  // Search the Payment from the MP payment's external_reference
  const payment = await prisma.payment.findFirst({
    where: {
      uid: mercadoPagoPayment.external_reference,
    },
    select: {
      id: true,
      bookingId: true,
      data: true,
      success: true,
    },
  });

  if (!payment?.bookingId) {
    console.error("MercadoPago: Payment Not Found");
    throw new HttpCode({ statusCode: 204, message: "Payment not found" });
  }

  // `external_reference` is chosen by whoever creates the charge, so without this another connected
  // seller could confirm this booking with a payment made to their own account.
  const { preference } = paymentDataSchema.parse(payment.data);
  if (preference.collector_id !== mercadoPagoPayment.collector_id) {
    throw new HttpCode({
      statusCode: 200,
      message: `MercadoPago payment ${mercadoPagoPayment.id} was collected by a different seller`,
    });
  }

  // MercadoPago notifies the same payment more than once.
  if (payment.success) {
    throw new HttpCode({ statusCode: 200, message: `Payment ${payment.id} was already processed` });
  }

  // The MercadoPago `paymentId` is only available on the webhook event, so we
  // persist it into `data` here (used later by `PaymentService.refund`).
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      data: Object.assign({}, payment.data, {
        paymentId: mercadoPagoPayment.id,
      }) as unknown as Prisma.InputJsonValue,
    },
  });

  const traceContext = distributedTracing.createTrace("mercadopago_webhook", {
    meta: { paymentId: payment.id, bookingId: payment.bookingId },
  });

  return await handlePaymentSuccess({
    paymentId: payment.id,
    bookingId: payment.bookingId,
    appSlug: appConfig.slug,
    traceContext,
  });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method !== "POST") {
      throw new HttpCode({ statusCode: 405, message: "Method Not Allowed" });
    }

    const bodyRaw = await getRawBody(req);
    const bodyAsString = bodyRaw.toString();

    const parse = eventSchema.safeParse(JSON.parse(bodyAsString));
    if (!parse.success) {
      console.error(parse.error);
      throw new HttpCode({ statusCode: 400, message: "Bad Request" });
    }

    const { data: parsedPayload } = parse;

    if (
      parsedPayload.type === "payment" &&
      (parsedPayload.action === "payment.created" || parsedPayload.action === "payment.updated")
    ) {
      return await handleMercadoPagoPaymentSuccess(parsedPayload);
    } else {
      throw new HttpCode({
        statusCode: 202,
        message: `Unhandled MercadoPago Webhook event type ${parsedPayload.type} (${parsedPayload.action})`,
      });
    }
  } catch (_err) {
    const err = getErrorFromUnknown(_err);
    console.error(`Webhook Error: ${err.message}`);
    // Anything but a 2xx makes MercadoPago retry, which is what an unexpected failure needs: the
    // booker already paid. HttpErrors are outcomes a retry wouldn't change.
    res.status(_err instanceof HttpCode ? 200 : 500).send({
      message: err.message,
      stack: IS_PRODUCTION ? undefined : err.stack,
    });
    return;
  }
}

// Only the fields used here: MercadoPago's formats for the rest vary between notifications.
const eventSchema = z.object({
  action: z.enum(["payment.created", "payment.updated"]),
  data: z.object({
    // Ends up in the URL of an API call made with the seller's token.
    id: z.coerce.string().regex(/^\d+$/),
  }),
  type: z.enum(["payment"]),
  user_id: z.coerce.number(),
});

const paymentDataSchema = z.object({ preference: z.object({ collector_id: z.number() }) });
