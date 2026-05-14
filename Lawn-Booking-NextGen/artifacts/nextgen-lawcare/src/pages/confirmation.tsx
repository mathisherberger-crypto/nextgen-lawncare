import { Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetBooking, getGetBookingQueryKey } from "@workspace/api-client-react";
import {
  CheckCircle,
  CalendarDays,
  Clock,
  MapPin,
  Leaf,
  Phone,
  Mail,
  ArrowRight,
  Banknote,
  Smartphone,
} from "lucide-react";

const PAYMENT_LABELS: Record<string, { label: string; icon: React.ElementType; note: string }> = {
  cash: {
    label: "Cash",
    icon: Banknote,
    note: "Please have cash ready on the day of service.",
  },
  cashapp: {
    label: "Cash App",
    icon: Smartphone,
    note: "We'll send you our $Cashtag to pay after the job is done.",
  },
  paypal: {
    label: "PayPal",
    icon: Smartphone,
    note: "We'll send you our PayPal link to pay after the job is done.",
  },
  venmo: {
    label: "Venmo",
    icon: Smartphone,
    note: "We'll send you our Venmo handle to pay after the job is done.",
  },
  stripe: {
    label: "Card (Online)",
    icon: Banknote,
    note: "Your card payment was processed securely online via Stripe.",
  },
};

export default function Confirmation() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const idStr = params.get("id");
  const id = idStr ? parseInt(idStr, 10) : null;

  const { data: booking, isLoading } = useGetBooking(id!, {
    query: {
      enabled: !!id,
      queryKey: getGetBookingQueryKey(id!),
    },
  });

  if (!id) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/20">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">No booking found.</p>
          <Link href="/book">
            <Button>Book a Service</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/20 py-16">
      <div className="container mx-auto px-4 md:px-6 max-w-lg">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-16 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        ) : booking ? (
          <div className="space-y-6">
            {/* Success Header */}
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-primary/10 rounded-full mb-6">
                <CheckCircle className="h-10 w-10 text-primary" />
              </div>
              <Badge className="mb-3 bg-primary/10 text-primary border-primary/20">
                Booking Confirmed
              </Badge>
              <h1 className="text-4xl font-serif font-bold text-foreground mb-3">
                You're All Set!
              </h1>
              <p className="text-muted-foreground text-lg">
                We've received your booking and will send a confirmation to{" "}
                <span className="font-semibold text-foreground">
                  {booking.customerEmail}
                </span>
                .
              </p>
            </div>

            {/* Booking Summary Card */}
            <Card className="border-card-border shadow-sm rounded-2xl overflow-hidden">
              <div className="bg-primary/5 border-b border-primary/10 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Leaf className="h-5 w-5 text-primary" />
                  <span className="font-serif font-bold text-primary">
                    NextGen LawCare
                  </span>
                </div>
                <Badge
                  variant="secondary"
                  className="capitalize"
                  data-testid="status-booking"
                >
                  {booking.status}
                </Badge>
              </div>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg mt-0.5">
                    <Leaf className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">Service</p>
                    <p className="font-semibold" data-testid="text-service-name">
                      {booking.serviceName}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg mt-0.5">
                    <CalendarDays className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">Date</p>
                    <p className="font-semibold" data-testid="text-scheduled-date">
                      {booking.scheduledDate}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg mt-0.5">
                    <Clock className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">Time</p>
                    <p className="font-semibold" data-testid="text-scheduled-time">
                      {booking.scheduledTime}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg mt-0.5">
                    <MapPin className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">Address</p>
                    <p className="font-semibold" data-testid="text-address">
                      {booking.address}
                    </p>
                  </div>
                </div>

                {/* Payment Method */}
                {booking.paymentMethod && (() => {
                  const pm = PAYMENT_LABELS[booking.paymentMethod] ?? PAYMENT_LABELS.cash;
                  const Icon = pm.icon;
                  return (
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg mt-0.5">
                        <Icon className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-0.5">Payment</p>
                        <p className="font-semibold" data-testid="text-payment-method">
                          {pm.label}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">{pm.note}</p>
                      </div>
                    </div>
                  );
                })()}

                <div className="border-t border-border pt-4">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                    Your Contact Info
                  </p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                      <span data-testid="text-customer-email">
                        {booking.customerEmail}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                      <span data-testid="text-customer-phone">
                        {booking.customerPhone}
                      </span>
                    </div>
                  </div>
                </div>

                {booking.notes && (
                  <div className="border-t border-border pt-4">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                      Notes
                    </p>
                    <p className="text-sm text-foreground" data-testid="text-notes">
                      {booking.notes}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* What's Next */}
            <Card className="border-primary/20 bg-primary/5 rounded-2xl">
              <CardContent className="p-6">
                <h3 className="font-serif font-bold text-lg mb-3">
                  What Happens Next?
                </h3>
                <ol className="space-y-3 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-primary">1.</span>
                    We'll send a confirmation email within the hour.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-primary">2.</span>
                    You'll receive a text reminder the evening before your appointment.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-primary">3.</span>
                    On the day, we'll text you 30 minutes before we arrive.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold text-primary">4.</span>
                    After the job, pay with your chosen method — then enjoy your lawn.
                  </li>
                </ol>
              </CardContent>
            </Card>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/" className="flex-1">
                <Button
                  variant="outline"
                  className="w-full"
                  data-testid="button-back-home"
                >
                  Back to Home
                </Button>
              </Link>
              <Link href="/book" className="flex-1">
                <Button
                  className="w-full font-semibold"
                  data-testid="button-book-another"
                >
                  Book Another Service
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="text-center py-16">
            <p className="text-muted-foreground mb-4">
              Booking not found. It may still be processing.
            </p>
            <Link href="/">
              <Button variant="outline">Return Home</Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
