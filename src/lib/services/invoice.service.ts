import { prisma } from "@/lib/prisma";

function escHtml(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function generateOrderDocumentHtml(params: {
  orderId: string;
  userId?: string;
  isAdmin?: boolean;
  type?: "invoice" | "packing-slip";
}): Promise<string | null> {
  const order = await prisma.order.findFirst({
    where: params.isAdmin
      ? { id: params.orderId }
      : { id: params.orderId, userId: params.userId },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" } },
      redemption: { include: { coupon: { select: { code: true } } } },
    },
  });

  if (!order) return null;

  const settings = await prisma.storeSetting.findMany({
    where: {
      key: {
        in: [
          "store_name",
          "brand_house",
          "support_email",
          "support_phone",
          "business_address",
        ],
      },
    },
  });
  const cfg = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const storeName = cfg.store_name || "Crunch & Clove";
  const brandHouse = cfg.brand_house || "Elite Bazaar";
  const isSlip = params.type === "packing-slip";
  const payment = order.payments[0];

  const rowsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td>${escHtml(item.productName)}</td>
        <td><code>${escHtml(item.sku)}</code></td>
        <td>${item.weightGrams} g</td>
        <td style="text-align:right">${item.quantity}</td>
        ${
          isSlip
            ? ""
            : `<td style="text-align:right">₹${Number(item.unitPrice).toFixed(2)}</td>
               <td style="text-align:right">₹${Number(item.totalPrice).toFixed(2)}</td>`
        }
      </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${isSlip ? "Packing Slip" : "Invoice"} ${escHtml(order.orderNumber)} — ${escHtml(storeName)}</title>
  <style>
    body { font-family: Inter, system-ui, -apple-system, sans-serif; color: #1C1917; background: #fff; margin: 0; padding: 36px; line-height: 1.5; }
    .container { max-width: 820px; margin: 0 auto; border: 1px solid #E7E2D8; border-radius: 14px; padding: 32px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #D4AF37; padding-bottom: 20px; margin-bottom: 24px; }
    .brand { font-size: 22px; font-weight: 700; color: #141210; }
    .sub { font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #8B6914; }
    .meta { text-align: right; font-size: 13px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; font-size: 13px; }
    h3 { font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #78716C; margin: 0 0 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th { text-align: left; padding: 10px 8px; background: #F7F5EF; border-bottom: 1px solid #E7E2D8; font-weight: 600; }
    td { padding: 10px 8px; border-bottom: 1px solid #F0ECE3; }
    .totals { margin-top: 20px; margin-left: auto; max-width: 300px; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
    .grand { border-top: 2px solid #1C1917; font-weight: 700; font-size: 15px; padding-top: 8px !important; margin-top: 4px; }
    @media print { body { padding: 0; } .container { border: none; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <div class="brand">${escHtml(storeName)}</div>
        <div class="sub">${escHtml(brandHouse)}</div>
        ${cfg.business_address ? `<p style="font-size:12px;color:#57534E;margin:6px 0 0">${escHtml(cfg.business_address)}</p>` : ""}
        ${cfg.support_email || cfg.support_phone ? `<p style="font-size:12px;color:#57534E;margin:2px 0 0">${escHtml(cfg.support_email)} ${cfg.support_phone ? `· ${escHtml(cfg.support_phone)}` : ""}</p>` : ""}
      </div>
      <div class="meta">
        <div style="font-weight:700;font-size:16px">${isSlip ? "PACKING SLIP" : "TAX / ORDER INVOICE"}</div>
        <div>Order #: <strong>${escHtml(order.orderNumber)}</strong></div>
        <div>Date: ${new Date(order.createdAt).toLocaleString()}</div>
        <div>Status: ${escHtml(order.status)}</div>
      </div>
    </div>

    <div class="grid">
      <div>
        <h3>Ship To</h3>
        <strong>${escHtml(order.customerName)}</strong><br/>
        ${escHtml(order.customerPhone)}<br/>
        ${order.customerEmail ? `${escHtml(order.customerEmail)}<br/>` : ""}
        ${escHtml(order.addressLine1)}${order.addressLine2 ? `, ${escHtml(order.addressLine2)}` : ""}<br/>
        ${escHtml(order.city)}, ${escHtml(order.state)} — ${escHtml(order.postalCode)}<br/>
        ${escHtml(order.country)}
      </div>
      <div>
        <h3>Payment &amp; Shipping</h3>
        Method: ${escHtml(payment?.provider ?? "COD")}<br/>
        Payment Status: ${escHtml(payment?.status ?? "PENDING")}<br/>
        Fulfillment: ${escHtml(order.fulfillmentStatus)}<br/>
        ${order.courierName ? `Courier: ${escHtml(order.courierName)}<br/>` : ""}
        ${order.trackingNumber ? `Tracking #: ${escHtml(order.trackingNumber)}<br/>` : ""}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Product</th>
          <th>SKU</th>
          <th>Pack</th>
          <th style="text-align:right">Qty</th>
          ${isSlip ? "" : `<th style="text-align:right">Unit Price</th><th style="text-align:right">Total</th>`}
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    ${
      isSlip
        ? `<p style="margin-top:24px;font-size:12px;color:#57534E">Checked &amp; packed by ${escHtml(storeName)} fulfillment team.</p>`
        : `<div class="totals">
            <div><span>Subtotal</span><span>₹${Number(order.subtotal).toFixed(2)}</span></div>
            ${Number(order.discountAmount) > 0 ? `<div><span>Discount${order.redemption?.coupon?.code ? ` (${escHtml(order.redemption.coupon.code)})` : ""}</span><span>-₹${Number(order.discountAmount).toFixed(2)}</span></div>` : ""}
            <div><span>Shipping</span><span>${Number(order.shippingAmount) === 0 ? "₹0.00" : `₹${Number(order.shippingAmount).toFixed(2)}`}</span></div>
            ${Number(order.taxAmount) > 0 ? `<div><span>Tax</span><span>₹${Number(order.taxAmount).toFixed(2)}</span></div>` : ""}
            <div class="grand"><span>Total Payable</span><span>₹${Number(order.total).toFixed(2)}</span></div>
          </div>`
    }
  </div>
</body>
</html>`;
}

