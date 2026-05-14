import nodemailer from "nodemailer";
import { logger } from "./logger";

interface BookingEmailData {
  customerName: string;
  customerEmail: string;
  serviceName: string;
  scheduledDate: string;
  scheduledTime: string;
  address: string;
  paymentMethod: string;
  bookingId: number;
}

function getTransporter() {
  const host = process.env.EMAIL_HOST;
  const user = process.env.EMAIL_FROM;
  const pass = process.env.EMAIL_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port: parseInt(process.env.EMAIL_PORT ?? "587", 10),
    secure: process.env.EMAIL_PORT === "465",
    auth: { user, pass },
  });
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Cash (pay on the day of service)",
  cashapp: "Cash App (we'll send our $Cashtag after the job)",
  paypal: "PayPal (we'll send our link after the job)",
  venmo: "Venmo (we'll send our handle after the job)",
  stripe: "Credit/Debit Card (paid online via Stripe)",
};

export async function sendBookingConfirmation(data: BookingEmailData): Promise<void> {
  const transporter = getTransporter();

  if (!transporter) {
    logger.info("Email not configured — skipping confirmation email");
    return;
  }

  const paymentLabel = PAYMENT_METHOD_LABELS[data.paymentMethod] ?? data.paymentMethod;

  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: Georgia, serif; background: #f9fafb; margin: 0; padding: 20px;">
      <div style="max-width: 560px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
        <div style="background: #1a7a45; padding: 32px 40px;">
          <h1 style="margin: 0; color: #fff; font-size: 24px;">🌿 NextGen LawCare</h1>
          <p style="margin: 8px 0 0; color: rgba(255,255,255,0.8); font-size: 14px;">Booking Confirmation #${data.bookingId}</p>
        </div>
        <div style="padding: 32px 40px;">
          <h2 style="margin: 0 0 8px; color: #111827; font-size: 22px;">You're all set, ${data.customerName}!</h2>
          <p style="color: #6b7280; margin: 0 0 28px;">Your lawn care appointment has been booked. Here's a summary:</p>
          
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 28px;">
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #6b7280; font-size: 13px; width: 140px;">Service</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #111827; font-weight: 600;">${data.serviceName}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #6b7280; font-size: 13px;">Date</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #111827; font-weight: 600;">${data.scheduledDate}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #6b7280; font-size: 13px;">Time</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #111827; font-weight: 600;">${data.scheduledTime}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #6b7280; font-size: 13px;">Address</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #111827; font-weight: 600;">${data.address}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; color: #6b7280; font-size: 13px;">Payment</td>
              <td style="padding: 12px 0; color: #111827; font-weight: 600;">${paymentLabel}</td>
            </tr>
          </table>

          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px 20px; margin-bottom: 28px;">
            <p style="margin: 0; color: #166534; font-size: 14px;">
              <strong>What happens next?</strong><br>
              We'll confirm your appointment and text you 30 minutes before we arrive. No payment is due until the job is complete.
            </p>
          </div>

          <p style="color: #6b7280; font-size: 13px; margin: 0;">
            Have questions? Reply to this email and we'll get back to you quickly.
          </p>
        </div>
        <div style="background: #f9fafb; padding: 20px 40px; border-top: 1px solid #e5e7eb;">
          <p style="margin: 0; color: #9ca3af; font-size: 12px; text-align: center;">
            NextGen LawCare — Cutting Grass. Funding Purpose.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  await transporter.sendMail({
    from: `"NextGen LawCare" <${process.env.EMAIL_FROM}>`,
    to: data.customerEmail,
    subject: `Booking Confirmed — ${data.serviceName} on ${data.scheduledDate}`,
    html,
  });

  logger.info({ bookingId: data.bookingId, email: data.customerEmail }, "Confirmation email sent");
}
