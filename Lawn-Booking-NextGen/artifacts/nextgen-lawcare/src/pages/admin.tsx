import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useListBookings,
  useGetBookingStats,
} from "@workspace/api-client-react";
import { CalendarDays, CheckCircle, Clock, XCircle, Inbox } from "lucide-react";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200",
  completed: "bg-green-100 text-green-800 border-green-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
};

export default function Admin() {
  const { data: bookings, isLoading } = useListBookings();
  const { data: stats } = useGetBookingStats();

  return (
    <div className="min-h-screen bg-muted/20 py-12">
      <div className="container mx-auto px-4 md:px-6">
        <div className="mb-10">
          <h1 className="text-4xl font-serif font-bold text-foreground mb-1">
            Bookings
          </h1>
          <p className="text-muted-foreground">
            All customer bookings submitted through the site.
          </p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            {
              label: "Total",
              value: stats?.total,
              icon: Inbox,
              color: "text-foreground",
            },
            {
              label: "Pending",
              value: stats?.pending,
              icon: Clock,
              color: "text-yellow-600",
            },
            {
              label: "Confirmed",
              value: stats?.confirmed,
              icon: CalendarDays,
              color: "text-blue-600",
            },
            {
              label: "Completed",
              value: stats?.completed,
              icon: CheckCircle,
              color: "text-green-600",
            },
          ].map((s) => (
            <Card
              key={s.label}
              className="border-card-border rounded-2xl"
              data-testid={`stat-card-${s.label.toLowerCase()}`}
            >
              <CardHeader className="pb-1 pt-5 px-5">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {s.label}
                  </CardTitle>
                  <s.icon className={`h-4 w-4 ${s.color}`} />
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <p className={`text-3xl font-serif font-bold ${s.color}`}>
                  {s.value ?? "—"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Bookings Table */}
        <Card className="border-card-border rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-border px-6 py-4">
            <CardTitle className="text-lg font-serif">All Bookings</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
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
                      <TableHead>Status</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings.map((b) => (
                      <TableRow
                        key={b.id}
                        className="hover:bg-muted/20"
                        data-testid={`row-booking-${b.id}`}
                      >
                        <TableCell className="text-muted-foreground font-mono text-xs">
                          {b.id}
                        </TableCell>
                        <TableCell className="font-semibold whitespace-nowrap">
                          {b.customerName}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <p data-testid={`text-email-${b.id}`}>
                              {b.customerEmail}
                            </p>
                            <p className="text-muted-foreground">
                              {b.customerPhone}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {b.serviceName}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="text-sm">
                            <p className="font-medium">{b.scheduledDate}</p>
                            <p className="text-muted-foreground">
                              {b.scheduledTime}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[200px] text-sm text-muted-foreground truncate">
                          {b.address}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${STATUS_STYLES[b.status] ?? ""}`}
                            data-testid={`badge-status-${b.id}`}
                          >
                            {b.status}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-[150px] text-sm text-muted-foreground truncate">
                          {b.notes ?? "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
