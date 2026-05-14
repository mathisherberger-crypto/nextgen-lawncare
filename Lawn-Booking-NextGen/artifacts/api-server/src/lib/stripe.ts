import Stripe from "stripe";
import { logger } from "./logger";

interface BookingForCheckout {
  id: number;
  customerName: string;
  customerEmail: string;
  serviceId: number;
  serviceName: string | null;
  scheduledDate: string;
}

type CheckoutResult =
  | { success: true; url: string }
  | { success: false; error: string };

export async function createStripeCheckout(
  booking: BookingForCheckout
): Promise<CheckoutResult> {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    logger.warn("STRIPE_SECRET_KEY not configured");
    return { success: false, error: "Stripe payments not configured. Please choose another payment method." };
  }

  try {
    const stripe = new Stripe(secretKey);

    const domains = process.env.REPLIT_DOMAINS?.split(",")[0] ?? "localhost:80";
    const baseUrl = `https://${domains}`;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      customer_email: booking.customerEmail,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: booking.serviceName ?? "Lawn Care Service",
              description: `Scheduled for ${booking.scheduledDate} — NextGen LawCare`,
            },
            unit_amount: 5000,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${baseUrl}/confirmation?id=${booking.id}&paid=true`,
      cancel_url: `${baseUrl}/confirmation?id=${booking.id}`,
      metadata: {
        bookingId: String(booking.id),
      },
    });

    return { success: true, url: session.url! };
  } catch (err) {
    logger.error({ err }, "Stripe checkout creation failed");
    return { success: false, error: "Failed to create payment session. Please try another method." };
  }
}
