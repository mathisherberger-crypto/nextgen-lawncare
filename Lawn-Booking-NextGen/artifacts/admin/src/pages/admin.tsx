import { useState, useMemo } from "react";
import { format, isSameDay, parseISO, isToday } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import {
  useListBookings,
  useGetBookingStats,
  useUpdateBooking,
  getListBookingsQueryKey,
  getGetBookingStatsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  CheckCircle,
  Clock,
  Inbox,
  XCircle,
  Leaf,
  LogOut,
  Banknote,
  Smartphone,
  MapPin,
  ExternalLink,
  Phone,
  Mail,
  CreditCard,
  ChevronRight,
} from "lucide-react";

type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

type Booking = {
  id: number;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  address: string | null;
  serviceId: number | null;
  serviceName: string | null;
  scheduledDate: string | null;
  scheduledTime: string | null;
  status: string;
  paymentMethod: string | null;
  notes: string | null;
  createdAt: string | null;
};

const STATUS_CONFIG: Record<BookingStatus, { label: string; pill: string; border: string; dot: string }> = {
  pending:   { label: "Pending",   pill: "bg-amber-50 text-amber-700 border-amber-200",  border: "border-l-amber-400",  dot: "bg-amber-400" },
  confirmed: { label: "Confirmed", pill: "bg-blue-50 text-blue-700 border-blue-200",    border: "border-l-blue-400",   dot: "bg-blue-400" },
  completed: { label: "Completed", pill: "bg-emerald-50 text-emerald-700 border-emerald-200", border: "border-l-emerald-400", dot: "bg-emerald-400" },
  cancelled: { label: "Cancelled", pill: "bg-red-50 text-red-700 border-red-200",       border: "border-l-red-400",    dot: "bg-red-400" },
};

const PAYMENT_ICONS: Record<string, React.ElementType> = {
  cash: Banknote, cashapp: Smartphone, paypal: Smartphone, venmo: Smartphone, stripe: CreditCard,
};
const PAYMENT_LABELS: Record<string, string> = {
  cash: "Cash", cashapp: "Cash App", paypal: "PayPal", venmo: "Venmo", stripe: "Card (Online)",
};

function mapsUrl(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

function initials(name: string) {
  return name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

const AVATAR_COLORS = [
  "bg-violet-100 text-violet-700",
  "bg-sky-100 text-sky-700",
  "bg-rose-100 text-rose-700",
  "bg-amber-100 text-amber-700",
  "bg-teal-100 text-teal-700",
  "bg-indigo-100 text-indigo-700",
];

function avatarColor(id: number) {
  return AVATAR_COLORS[id % AVATAR_COLORS.length];
}

function StatusSelect({ bookingId, currentStatus }: { bookingId: number; currentStatus: string }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateBooking = useUpdateBooking();
  const [optimisticStatus, setOptimisticStatus] = useState<string>(currentStatus);

  const handleChange = (newStatus: string) => {
    const prev = optimisticStatus;
    setOptimisticStatus(newStatus);
    updateBooking.mutate(
      { id: bookingId, data: { status: newStatus as BookingStatus } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetBookingStatsQueryKey() });
          toast({ title: "Status updated", description: `Booking #${bookingId} is now ${newStatus}.` });
        },
        onError: () => {
          setOptimisticStatus(prev);
          toast({ title: "Update failed", description: "Could not update status.", variant: "destructive" });
        },
      }
    );
  };

  const cfg = STATUS_CONFIG[optimisticStatus as BookingStatus];

  return (
    <Select value={optimisticStatus} onValueChange={handleChange} disabled={updateBooking.isPending}>
      <SelectTrigger className={`h-7 w-32 text-xs font-semibold border rounded-full px-3 ${cfg?.pill ?? ""}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="pending">Pending</SelectItem>
        <SelectItem value="confirmed">Confirmed</SelectItem>
        <SelectItem value="completed">Completed</SelectItem>
        <SelectItem value="cancelled">Cancelled</SelectItem>
      </SelectContent>
    </Select>
  );
}

function RejectButton({ bookingId, currentStatus }: { bookingId: number; currentStatus: string }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateBooking = useUpdateBooking();

  if (currentStatus === "cancelled") return null;

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => {
        updateBooking.mutate(
          { id: bookingId, data: { status: "cancelled" } },
          {
            onSuccess: () => {
              queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });
              queryClient.invalidateQueries({ queryKey: getGetBookingStatsQueryKey() });
              toast({ title: "Job rejected", description: `Booking #${bookingId} cancelled.` });
            },
            onError: () => {
              toast({ title: "Failed", description: "Could not reject booking.", variant: "destructive" });
            },
          }
        );
      }}
      disabled={updateBooking.isPending}
      className="h-7 px-3 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-200 rounded-full"
    >
      <XCircle className="h-3 w-3 mr-1" />
      Reject
    </Button>
  );
}

function BookingCard({ booking }: { booking: Booking }) {
  const cfg = STATUS_CONFIG[booking.status as BookingStatus];
  const PayIcon = PAYMENT_ICONS[booking.paymentMethod ?? "cash"] ?? Banknote;
  const avatarCls = avatarColor(booking.id);

  return (
    <div className={`relative bg-white rounded-2xl border border-border border-l-4 ${cfg?.border ?? "border-l-gray-300"} shadow-sm overflow-hidden transition-shadow hover:shadow-md`}>
      {/* Header row */}
      <div className="flex items-start gap-3 px-4 pt-4 pb-3">
        <div className={`h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${avatarCls}`}>
          {initials(booking.customerName)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-sm leading-tight">{booking.customerName}</p>
            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border capitalize shrink-0 ${cfg?.pill ?? ""}`}>
              {booking.status}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">#{booking.id} · {booking.serviceName ?? "—"}</p>
        </div>
      </div>

      {/* Info grid */}
      <div className="px-4 pb-3 space-y-1.5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5 shrink-0 text-primary/60" />
          <span className="font-medium text-foreground">{booking.scheduledTime ?? "—"}</span>
        </div>

        {booking.customerEmail && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{booking.customerEmail}</span>
          </div>
        )}

        {booking.customerPhone && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span>{booking.customerPhone}</span>
          </div>
        )}

        {booking.address && (
          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary/70" />
            <div className="min-w-0">
              <p className="leading-snug truncate">{booking.address}</p>
              <a
                href={mapsUrl(booking.address)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary font-semibold hover:underline mt-0.5"
              >
                Open in Maps <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <PayIcon className="h-3.5 w-3.5 shrink-0" />
          <span>{PAYMENT_LABELS[booking.paymentMethod ?? "cash"] ?? "Cash"}</span>
        </div>

        {booking.notes && (
          <div className="mt-2 bg-muted/40 rounded-xl px-3 py-2">
            <p className="text-xs text-muted-foreground italic leading-relaxed">"{booking.notes}"</p>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-muted/20 border-t border-border/60">
        <StatusSelect bookingId={booking.id} currentStatus={booking.status} />
        <RejectButton bookingId={booking.id} currentStatus={booking.status} />
      </div>
    </div>
  );
}

function CalendarView({ bookings }: { bookings: Booking[] }) {
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(new Date());

  const bookedDates = useMemo(() => {
    const seen = new Set<string>();
    return bookings.filter((b) => b.scheduledDate).reduce<Date[]>((acc, b) => {
      if (!seen.has(b.scheduledDate!)) { seen.add(b.scheduledDate!); acc.push(parseISO(b.scheduledDate!)); }
      return acc;
    }, []);
  }, [bookings]);

  const bookingsByDate = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const b of bookings) {
      if (b.scheduledDate) {
        const arr = map.get(b.scheduledDate) ?? [];
        arr.push(b);
        map.set(b.scheduledDate, arr);
      }
    }
    return map;
  }, [bookings]);

  const dayBookings = useMemo(() => {
    if (!selectedDay) return [];
    return bookings.filter((b) => b.scheduledDate && isSameDay(parseISO(b.scheduledDate), selectedDay));
  }, [bookings, selectedDay]);

  const selectedKey = selectedDay ? format(selectedDay, "yyyy-MM-dd") : "";
  const todayCount = bookingsByDate.get(format(new Date(), "yyyy-MM-dd"))?.length ?? 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-6 items-start">
      {/* ── Calendar card ── */}
      <div className="space-y-4">
        <Card className="overflow-hidden rounded-3xl border-0 shadow-lg">
          {/* Green gradient header */}
          <div className="bg-gradient-to-br from-primary to-emerald-700 px-6 pt-6 pb-8 text-primary-foreground">
            <div className="flex items-center gap-2 mb-1">
              <Leaf className="h-4 w-4 opacity-80" />
              <span className="text-xs font-medium opacity-80 tracking-wide uppercase">Schedule</span>
            </div>
            <p className="text-2xl font-serif font-bold">{format(new Date(), "MMMM yyyy")}</p>
            {todayCount > 0 && (
              <p className="text-xs mt-1 opacity-75">
                {todayCount} booking{todayCount !== 1 ? "s" : ""} today
              </p>
            )}
          </div>

          {/* Calendar sits below the green banner */}
          <CardContent className="px-4 pt-2 pb-5 -mt-4 bg-white rounded-t-3xl">
            <Calendar
              mode="single"
              selected={selectedDay}
              onSelect={setSelectedDay}
              modifiers={{ booked: bookedDates }}
              modifiersClassNames={{ booked: "day-has-booking" }}
              className="[--cell-size:3rem] w-full"
            />
          </CardContent>
        </Card>

        {/* Legend */}
        <div className="flex items-center gap-4 px-1 flex-wrap">
          {(["pending", "confirmed", "completed", "cancelled"] as BookingStatus[]).map((s) => (
            <div key={s} className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${STATUS_CONFIG[s].dot}`} />
              <span className="text-xs text-muted-foreground capitalize">{s}</span>
            </div>
          ))}
        </div>

        {/* Upcoming jobs strip */}
        {bookings.filter((b) => b.scheduledDate && b.status !== "cancelled" && b.status !== "completed").length > 0 && (
          <Card className="rounded-2xl border-card-border shadow-sm">
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Upcoming Jobs</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-2">
              {bookings
                .filter((b) => b.scheduledDate && b.status !== "cancelled" && b.status !== "completed")
                .sort((a, b) => (a.scheduledDate ?? "").localeCompare(b.scheduledDate ?? ""))
                .slice(0, 4)
                .map((b) => {
                  const cfg = STATUS_CONFIG[b.status as BookingStatus];
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => b.scheduledDate && setSelectedDay(parseISO(b.scheduledDate))}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/40 transition-colors text-left group"
                    >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${cfg?.dot ?? "bg-gray-300"}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-none truncate">{b.customerName}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {b.scheduledDate ? format(parseISO(b.scheduledDate), "MMM d") : "—"} · {b.scheduledTime ?? "—"}
                        </p>
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  );
                })}
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Day detail panel ── */}
      <Card className="rounded-3xl border-0 shadow-lg overflow-hidden min-h-[460px]">
        {/* Panel header */}
        <div className={`px-6 py-5 border-b border-border/60 ${selectedDay && isToday(selectedDay) ? "bg-primary/5" : "bg-muted/20"}`}>
          {selectedDay ? (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {isToday(selectedDay) ? "Today" : format(selectedDay, "EEEE")}
                </p>
                <h2 className="text-xl font-serif font-bold text-foreground mt-0.5">
                  {format(selectedDay, "MMMM d, yyyy")}
                </h2>
              </div>
              {dayBookings.length > 0 && (
                <div className="flex items-center gap-2 shrink-0">
                  <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <p className="text-lg font-bold text-primary leading-none">{dayBookings.length}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    booking{dayBookings.length !== 1 ? "s" : ""}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <h2 className="text-lg font-serif text-muted-foreground">Select a day</h2>
          )}
        </div>

        <CardContent className="p-5">
          {!selectedDay ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="h-16 w-16 rounded-full bg-muted/40 flex items-center justify-center mb-4">
                <CalendarDays className="h-8 w-8 text-muted-foreground/50" />
              </div>
              <p className="text-sm font-medium text-muted-foreground">Click any day on the calendar</p>
              <p className="text-xs text-muted-foreground/60 mt-1">to see bookings for that date</p>
            </div>
          ) : dayBookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="h-16 w-16 rounded-full bg-muted/40 flex items-center justify-center mb-4">
                <Leaf className="h-8 w-8 text-muted-foreground/30" />
              </div>
              <p className="text-sm font-medium text-muted-foreground">No bookings on this day</p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                {bookedDates.length > 0 ? "Green dots mark days with bookings" : "Book a service to see it here"}
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 max-h-[600px] overflow-y-auto pr-0.5">
              {dayBookings.map((b) => (
                <BookingCard key={b.id} booking={b} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminDashboard() {
  const { data: bookings, isLoading } = useListBookings();
  const { data: stats } = useGetBookingStats();
  const { auth, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/30">
      <header className="bg-primary text-primary-foreground px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <Leaf className="h-6 w-6" />
          <div>
            <h1 className="font-serif font-bold text-lg leading-none">NextGen LawCare</h1>
            <p className="text-xs text-primary-foreground/70 mt-0.5">Admin Dashboard</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-primary-foreground/80 hidden sm:block">
            Signed in as <span className="font-semibold">{auth.username}</span>
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={logout}
            className="gap-2 bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground border-primary-foreground/20"
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 md:px-6 py-10 max-w-7xl">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total",     value: stats?.total,     icon: Inbox,        bg: "bg-slate-100",   text: "text-slate-700",   num: "text-slate-900" },
            { label: "Pending",   value: stats?.pending,   icon: Clock,        bg: "bg-amber-50",    text: "text-amber-600",   num: "text-amber-700" },
            { label: "Confirmed", value: stats?.confirmed, icon: CalendarDays, bg: "bg-blue-50",     text: "text-blue-600",    num: "text-blue-700" },
            { label: "Completed", value: stats?.completed, icon: CheckCircle,  bg: "bg-emerald-50",  text: "text-emerald-600", num: "text-emerald-700" },
          ].map((s) => (
            <Card key={s.label} className="rounded-2xl border-0 shadow-sm overflow-hidden" data-testid={`stat-${s.label.toLowerCase()}`}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{s.label}</p>
                  <div className={`h-8 w-8 rounded-xl ${s.bg} flex items-center justify-center`}>
                    <s.icon className={`h-4 w-4 ${s.text}`} />
                  </div>
                </div>
                <p className={`text-3xl font-serif font-bold ${s.num}`}>{s.value ?? "—"}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="calendar">
          <TabsList className="mb-6 bg-white border border-border shadow-sm rounded-xl p-1 h-auto">
            <TabsTrigger value="calendar" className="gap-2 rounded-lg data-[state=active]:shadow-sm px-5 py-2">
              <CalendarDays className="h-4 w-4" />
              Calendar
            </TabsTrigger>
            <TabsTrigger value="table" className="gap-2 rounded-lg data-[state=active]:shadow-sm px-5 py-2">
              <Inbox className="h-4 w-4" />
              All Bookings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="calendar">
            {isLoading ? (
              <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-6">
                <Skeleton className="h-96 rounded-3xl" />
                <Skeleton className="h-96 rounded-3xl" />
              </div>
            ) : (
              <CalendarView bookings={(bookings ?? []) as Booking[]} />
            )}
          </TabsContent>

          <TabsContent value="table">
            <Card className="rounded-2xl border-0 shadow-sm overflow-hidden">
              <CardHeader className="border-b border-border px-6 py-4 bg-white">
                <CardTitle className="text-lg font-serif">All Bookings</CardTitle>
              </CardHeader>
              <CardContent className="p-0 bg-white">
                {isLoading ? (
                  <div className="p-6 space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full rounded-lg" />
                    ))}
                  </div>
                ) : !bookings || bookings.length === 0 ? (
                  <div className="py-20 text-center">
                    <XCircle className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                    <p className="text-muted-foreground">No bookings yet.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30">
                          <TableHead className="w-10">#</TableHead>
                          <TableHead>Customer</TableHead>
                          <TableHead>Contact</TableHead>
                          <TableHead>Service</TableHead>
                          <TableHead>Date & Time</TableHead>
                          <TableHead>Address</TableHead>
                          <TableHead>Payment</TableHead>
                          <TableHead>Notes</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(bookings as Booking[]).map((b) => {
                          const PayIcon = PAYMENT_ICONS[b.paymentMethod ?? "cash"] ?? Banknote;
                          const cfg = STATUS_CONFIG[b.status as BookingStatus];
                          return (
                            <TableRow key={b.id} className="hover:bg-muted/20 align-middle" data-testid={`row-booking-${b.id}`}>
                              <TableCell className="text-muted-foreground font-mono text-xs">{b.id}</TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${avatarColor(b.id)}`}>
                                    {initials(b.customerName)}
                                  </div>
                                  <span className="font-semibold whitespace-nowrap text-sm">{b.customerName}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  <p>{b.customerEmail}</p>
                                  <p className="text-muted-foreground">{b.customerPhone}</p>
                                </div>
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-sm">{b.serviceName}</TableCell>
                              <TableCell className="whitespace-nowrap">
                                <div className="text-sm">
                                  <p className="font-medium">{b.scheduledDate}</p>
                                  <p className="text-muted-foreground">{b.scheduledTime}</p>
                                </div>
                              </TableCell>
                              <TableCell className="max-w-[180px]">
                                <div className="text-sm text-muted-foreground">
                                  <p className="truncate mb-1">{b.address}</p>
                                  {b.address && (
                                    <a href={mapsUrl(b.address)} target="_blank" rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-xs text-primary font-medium hover:underline">
                                      <MapPin className="h-3 w-3" /> Maps <ExternalLink className="h-2.5 w-2.5" />
                                    </a>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1.5 text-sm whitespace-nowrap">
                                  <PayIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                  <span>{PAYMENT_LABELS[b.paymentMethod ?? "cash"] ?? "Cash"}</span>
                                </div>
                              </TableCell>
                              <TableCell className="max-w-[150px] text-sm text-muted-foreground truncate">{b.notes ?? "—"}</TableCell>
                              <TableCell>
                                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border capitalize ${cfg?.pill ?? ""}`}>
                                  {b.status}
                                </span>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <StatusSelect bookingId={b.id} currentStatus={b.status} />
                                  <RejectButton bookingId={b.id} currentStatus={b.status} />
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
