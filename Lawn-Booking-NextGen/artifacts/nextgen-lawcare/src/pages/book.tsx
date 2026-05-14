import { useForm } from "react-hook-form";
import { useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useListServices, useCreateBooking } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import {
  CalendarDays,
  Clock,
  User,
  MapPin,
  Phone,
  Mail,
  Leaf,
  Banknote,
  Smartphone,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { getListBookingsQueryKey, getGetBookingStatsQueryKey } from "@workspace/api-client-react";

const bookingSchema = z.object({
  customerName: z.string().min(2, "Name must be at least 2 characters"),
  customerEmail: z.string().email("Please enter a valid email"),
  customerPhone: z.string().min(7, "Please enter a valid phone number"),
  address: z.string().min(5, "Please enter your full address"),
  serviceId: z.string().min(1, "Please select a service"),
  scheduledDate: z.string().min(1, "Please select a date"),
  scheduledTime: z.string().min(1, "Please select a time"),
  paymentMethod: z.enum(["cash", "cashapp", "paypal", "venmo", "stripe"], {
    required_error: "Please select a payment method",
  }),
  notes: z.string().optional(),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

const TIME_SLOTS = [
  "7:00 AM", "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM",
  "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM",
];

const PAYMENT_OPTIONS = [
  {
    value: "cash",
    label: "Cash",
    description: "Pay with cash on the day of service",
    icon: Banknote,
  },
  {
    value: "cashapp",
    label: "Cash App",
    description: "Send payment via Cash App after service",
    icon: Smartphone,
  },
  {
    value: "paypal",
    label: "PayPal",
    description: "Send payment via PayPal after service",
    icon: Smartphone,
  },
  {
    value: "venmo",
    label: "Venmo",
    description: "Send payment via Venmo after service",
    icon: Smartphone,
  },
  {
    value: "stripe",
    label: "Card (Online)",
    description: "Pay securely online with a debit or credit card",
    icon: Banknote,
  },
];

export default function Book() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const honeypotRef = useRef<HTMLInputElement>(null);
  const { data: services, isLoading: servicesLoading } = useListServices();
  const createBooking = useCreateBooking();

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      address: "",
      serviceId: "",
      scheduledDate: "",
      scheduledTime: "",
      paymentMethod: undefined,
      notes: "",
    },
  });

  const selectedServiceId = form.watch("serviceId");
  const selectedService = services?.find((s) => String(s.id) === selectedServiceId);

  const onSubmit = (values: BookingFormValues) => {
    if (honeypotRef.current?.value) return;

    createBooking.mutate(
      {
        data: {
          customerName: values.customerName,
          customerEmail: values.customerEmail,
          customerPhone: values.customerPhone,
          address: values.address,
          serviceId: parseInt(values.serviceId, 10),
          scheduledDate: values.scheduledDate,
          scheduledTime: values.scheduledTime,
          paymentMethod: values.paymentMethod,
          notes: values.notes || null,
        },
      },
      {
        onSuccess: (booking) => {
          queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetBookingStatsQueryKey() });
          setLocation(`/confirmation?id=${booking.id}`);
        },
        onError: () => {
          toast({
            title: "Something went wrong",
            description: "We couldn't submit your booking. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="min-h-screen bg-muted/20 py-16">
      <div className="container mx-auto px-4 md:px-6 max-w-2xl">
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
            Schedule Your Service
          </Badge>
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-4">
            Book a Visit
          </h1>
          <p className="text-muted-foreground text-lg">
            Fill in your details below and we'll confirm your appointment within
            the hour.
          </p>
        </div>

        <Card className="border-card-border shadow-sm rounded-2xl overflow-hidden">
          <CardContent className="p-4 md:p-8">
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6"
              >
                {/* Honeypot — hidden from humans, traps bots */}
                <input
                  ref={honeypotRef}
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  style={{ position: "absolute", left: "-9999px", opacity: 0, pointerEvents: "none" }}
                />

                {/* Personal Details */}
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <User className="h-4 w-4 text-primary" />
                    <h2 className="font-serif font-semibold text-lg">
                      Your Details
                    </h2>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="customerName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Jane Smith"
                              {...field}
                              data-testid="input-customer-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="customerEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            <span className="flex items-center gap-1">
                              <Mail className="h-3 w-3" /> Email
                            </span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="jane@example.com"
                              {...field}
                              data-testid="input-customer-email"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="customerPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" /> Phone
                            </span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="tel"
                              placeholder="(555) 123-4567"
                              {...field}
                              data-testid="input-customer-phone"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" /> Service Address
                            </span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="123 Maple Street, City, State"
                              {...field}
                              data-testid="input-address"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Service Selection */}
                <div className="border-t border-border pt-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Leaf className="h-4 w-4 text-primary" />
                    <h2 className="font-serif font-semibold text-lg">
                      Service Selection
                    </h2>
                  </div>
                  <FormField
                    control={form.control}
                    name="serviceId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Choose a Service</FormLabel>
                        {servicesLoading ? (
                          <Skeleton className="h-10 w-full" />
                        ) : (
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger data-testid="select-service">
                                <SelectValue placeholder="Select a service..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {services?.map((s) => (
                                <SelectItem
                                  key={s.id}
                                  value={String(s.id)}
                                  data-testid={`option-service-${s.id}`}
                                >
                                  {s.name} — From ${s.priceFrom}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {selectedService && (
                    <div className="mt-3 p-3 bg-primary/5 border border-primary/10 rounded-lg text-sm text-muted-foreground">
                      Starting from{" "}
                      <span className="font-bold text-primary text-base">
                        ${selectedService.priceFrom}
                      </span>{" "}
                      · {selectedService.durationMinutes} min · {selectedService.description}
                    </div>
                  )}
                </div>

                {/* Scheduling */}
                <div className="border-t border-border pt-6">
                  <div className="flex items-center gap-2 mb-4">
                    <CalendarDays className="h-4 w-4 text-primary" />
                    <h2 className="font-serif font-semibold text-lg">
                      Preferred Schedule
                    </h2>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="scheduledDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date</FormLabel>
                          <FormControl>
                            <Input
                              type="date"
                              min={today}
                              {...field}
                              data-testid="input-scheduled-date"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="scheduledTime"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> Preferred Time
                            </span>
                          </FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger data-testid="select-time">
                                <SelectValue placeholder="Pick a time slot" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {TIME_SLOTS.map((slot) => (
                                <SelectItem
                                  key={slot}
                                  value={slot}
                                  data-testid={`option-time-${slot}`}
                                >
                                  {slot}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Payment Method */}
                <div className="border-t border-border pt-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Banknote className="h-4 w-4 text-primary" />
                    <h2 className="font-serif font-semibold text-lg">
                      Payment Method
                    </h2>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Payment is collected on the day of service — no charge until your lawn is cut.
                  </p>
                  <FormField
                    control={form.control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
                            {PAYMENT_OPTIONS.map((opt) => {
                              const Icon = opt.icon;
                              const selected = field.value === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => field.onChange(opt.value)}
                                  data-testid={`payment-option-${opt.value}`}
                                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 text-center transition-all cursor-pointer ${
                                    selected
                                      ? "border-primary bg-primary/5 text-primary"
                                      : "border-border bg-card text-muted-foreground hover:border-primary/40"
                                  }`}
                                >
                                  <Icon className={`h-6 w-6 ${selected ? "text-primary" : "text-muted-foreground"}`} />
                                  <span className="font-semibold text-sm text-foreground">{opt.label}</span>
                                  <span className="text-xs leading-tight">{opt.description}</span>
                                </button>
                              );
                            })}
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Notes */}
                <div className="border-t border-border pt-6">
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Special Instructions (optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="E.g. gate code, specific areas to focus on, dog in yard..."
                            className="resize-none"
                            rows={3}
                            {...field}
                            data-testid="textarea-notes"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Price summary banner */}
                {selectedService && (
                  <div className="bg-primary/5 border border-primary/15 rounded-xl px-5 py-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Estimated price</p>
                      <p className="font-serif font-bold text-xl text-primary">
                        From ${selectedService.priceFrom}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground text-right max-w-[160px]">
                      Final price confirmed before we start. No surprises.
                    </p>
                  </div>
                )}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full text-lg py-6 font-semibold"
                  disabled={createBooking.isPending}
                  data-testid="button-submit-booking"
                >
                  {createBooking.isPending
                    ? "Submitting..."
                    : "Confirm My Booking"}
                </Button>

                <p className="text-center text-xs text-muted-foreground">
                  No payment now — you only pay after your lawn is cut.
                </p>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
