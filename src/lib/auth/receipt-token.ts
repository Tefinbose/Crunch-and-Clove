import crypto from "crypto";

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET must be configured.");
  }
  return secret;
}

export function createOrderReceiptToken(orderNumber: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`order-receipt:${orderNumber}`)
    .digest("hex");
}

export function verifyOrderReceiptToken(
  orderNumber: string,
  token: string,
): boolean {
  if (!orderNumber || !token) return false;
  const expected = createOrderReceiptToken(orderNumber);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

