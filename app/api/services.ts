import Stripe from "stripe";
import nodemailer from "nodemailer";
const secret = process.env.STRIPE_SECRET_KEY;
export const stripe = secret?.startsWith("sk_test_")
  ? new Stripe(secret)
  : null;
export async function hosted(x: any) {
  const url = process.env.APP_URL || "http://127.0.0.1:3000";
  return await stripe!.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    client_reference_id: x.ref,
    expires_at: Math.floor(Date.now() / 1000) + 1860,
    success_url: url + "/?session={CHECKOUT_SESSION_ID}",
    cancel_url: url + "/?cancel=" + x.key,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "bdt",
          unit_amount: x.total * 100,
          product_data: { name: "TEST ONLY - " + x.name + " " + x.ref },
        },
      },
    ],
  });
}
export async function notifyGuest(x: any) {
  const { SMTP_URL, SMTP_FROM } = process.env;
  if (!SMTP_URL || !SMTP_FROM) return;
  try {
    await nodemailer.createTransport(SMTP_URL).sendMail({
      from: SMTP_FROM,
      to: x.email,
      subject: "Demo stay " + x.ref,
      text: [
        "Independent test only. No actual hotel reservation.",
        x.name,
        x.start + " to " + x.end,
        "Rooms: " + x.count,
        "BDT " + x.total,
        x.payment,
        x.ref,
      ].join("\n"),
    });
    x.mail = "Confirmation email submitted.";
  } catch {
    x.mail = "Email failed. Please print this confirmation.";
  }
}
