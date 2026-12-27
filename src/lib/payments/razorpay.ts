import crypto from "crypto";
import { AppError } from "@/lib/api/response";
import { isRazorpayConfigured } from "@/lib/payments/config";

type RazorpayOrderResponse = {
  id: string;
  entity: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string;
  status: string;
};

type RazorpayRefundResponse = {
  id: string;
  entity: string;
  amount: number;
  status: string;
  payment_id: string;
};

function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!isRazorpayConfigured() || !keyId || !keySecret || !webhookSecret) {
    throw new AppError(
      "RAZORPAY_NOT_CONFIGURED",
      "Online payments via Razorpay are disabled until valid gateway credentials are configured.",
      503,
    );
  }

  return { keyId, keySecret, webhookSecret };
}

export async function createRazorpayGatewayOrder(params: {
  amountInRupees: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ order: RazorpayOrderResponse; keyId: string }> {
  const { keyId, keySecret } = getRazorpayCredentials();
  const amountPaise = Math.round(params.amountInRupees * 100);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    throw new AppError(
      "INVALID_AMOUNT",
      "Minimum payable amount for online payment is ₹1.00",
      422,
    );
  }

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: params.currency ?? "INR",
      receipt: params.receipt,
      notes: params.notes ?? {},
    }),
  });

  if (!res.ok) {
    throw new AppError(
      "RAZORPAY_ORDER_FAILED",
      "Failed to create payment order with Razorpay.",
      502,
    );
  }

  const order = (await res.json()) as RazorpayOrderResponse;
  return { order, keyId };
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const { keySecret } = getRazorpayCredentials();
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  const providedBuf = Buffer.from(params.razorpaySignature.trim());
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
): boolean {
  const { webhookSecret } = getRazorpayCredentials();
  if (!signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const providedBuf = Buffer.from(signatureHeader.trim());
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export async function refundRazorpayPayment(params: {
  paymentId: string;
  amountInRupees: number;
  notes?: Record<string, string>;
}): Promise<RazorpayRefundResponse> {
  const { keyId, keySecret } = getRazorpayCredentials();
  const amountPaise = Math.round(params.amountInRupees * 100);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    throw new AppError("INVALID_REFUND_AMOUNT", "Invalid refund amount", 422);
  }

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(params.paymentId)}/refund`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        notes: params.notes ?? {},
      }),
    },
  );

  if (!res.ok) {
    throw new AppError(
      "RAZORPAY_REFUND_FAILED",
      "Failed to process refund with Razorpay.",
      502,
    );
  }

  return (await res.json()) as RazorpayRefundResponse;
}

