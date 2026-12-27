export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_SECRET &&
      process.env.RAZORPAY_WEBHOOK_SECRET,
  );
}

export type PaymentCapabilities = {
  codEnabled: boolean;
  onlinePaymentsEnabled: boolean;
  razorpayConfigured: boolean;
};

export function resolvePaymentCapabilities(
  settingsMap: Record<string, string>,
): PaymentCapabilities {
  const razorpayConfigured = isRazorpayConfigured();
  const codSetting = settingsMap["cod_enabled"];
  const onlineSetting = settingsMap["online_payments_enabled"];

  return {
    codEnabled: codSetting === undefined ? true : codSetting === "true",
    onlinePaymentsEnabled: razorpayConfigured && onlineSetting === "true",
    razorpayConfigured,
  };
}

