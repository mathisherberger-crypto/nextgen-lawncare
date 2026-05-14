import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { bookingsTable, servicesTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import {
  CreateBookingBody,
  UpdateBookingBody,
  GetBookingParams,
  UpdateBookingParams,
  CreateCheckoutSessionParams,
} from "@workspace/api-zod";
import { sendBookingConfirmation } from "../lib/email";
import { createStripeCheckout } from "../lib/stripe";
import { bookingCreateLimiter } from "../lib/rate-limiters";

const router: IRouter = Router();

router.get("/bookings", async (req: Request, res: Response) => {
  try {
    const bookings = await db
      .select({
        id: bookingsTable.id,
        customerName: bookingsTable.customerName,
        customerEmail: bookingsTable.customerEmail,
        customerPhone: bookingsTable.customerPhone,
        address: bookingsTable.address,
        serviceId: bookingsTable.serviceId,
        serviceName: servicesTable.name,
        scheduledDate: bookingsTable.scheduledDate,
        scheduledTime: bookingsTable.scheduledTime,
        status: bookingsTable.status,
        paymentMethod: bookingsTable.paymentMethod,
        notes: bookingsTable.notes,
        createdAt: bookingsTable.createdAt,
      })
      .from(bookingsTable)
      .leftJoin(servicesTable, eq(bookingsTable.serviceId, servicesTable.id))
      .orderBy(bookingsTable.createdAt);
    res.json(bookings.map((b) => ({ ...b, createdAt: b.createdAt ? b.createdAt.toISOString() : null })));
  } catch (err) {
    req.log.error({ err }, "Failed to list bookings");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/bookings", bookingCreateLimiter, async (req: Request, res: Response) => {
  if (req.body._hp && String(req.body._hp).length > 0) {
    res.status(400).json({ error: "Bad request" });
    return;
  }

  const parsed = CreateBookingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const body = parsed.data;
  try {
    const [booking] = await db
      .insert(bookingsTable)
      .values({
        customerName: body.customerName,
        customerEmail: body.customerEmail,
        customerPhone: body.customerPhone,
        address: body.address,
        serviceId: body.serviceId,
        scheduledDate: body.scheduledDate,
        scheduledTime: body.scheduledTime,
        paymentMethod: body.paymentMethod,
        notes: body.notes ?? null,
        status: "pending",
      })
      .returning();

    const service = await db
      .select()
      .from(servicesTable)
      .where(eq(servicesTable.id, body.serviceId))
      .limit(1);

    const result = {
      ...booking,
      serviceName: service[0]?.name ?? "",
      createdAt: booking.createdAt.toISOString(),
    };

    sendBookingConfirmation({
      customerName: body.customerName,
      customerEmail: body.customerEmail,
      serviceName: service[0]?.name ?? "Lawn Service",
      scheduledDate: body.scheduledDate,
      scheduledTime: body.scheduledTime,
      address: body.address,
      paymentMethod: body.paymentMethod,
      bookingId: booking.id,
    }).catch((err) => req.log.error({ err }, "Failed to send confirmation email"));

    res.status(201).json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to create booking");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/bookings/stats/summary", async (req: Request, res: Response) => {
  try {
    const rows = await db
      .select({ status: bookingsTable.status, cnt: count() })
      .from(bookingsTable)
      .groupBy(bookingsTable.status);

    const stats: Record<string, number> = {
      total: 0,
      pending: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const row of rows) {
      const n = Number(row.cnt);
      stats[row.status] = n;
      stats.total += n;
    }
    res.json(stats);
  } catch (err) {
    req.log.error({ err }, "Failed to get booking stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/bookings/:id", async (req: Request, res: Response) => {
  const parsed = GetBookingParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  const { id } = parsed.data;
  try {
    const rows = await db
      .select({
        id: bookingsTable.id,
        customerName: bookingsTable.customerName,
        customerEmail: bookingsTable.customerEmail,
        customerPhone: bookingsTable.customerPhone,
        address: bookingsTable.address,
        serviceId: bookingsTable.serviceId,
        serviceName: servicesTable.name,
        scheduledDate: bookingsTable.scheduledDate,
        scheduledTime: bookingsTable.scheduledTime,
        status: bookingsTable.status,
        paymentMethod: bookingsTable.paymentMethod,
        notes: bookingsTable.notes,
        createdAt: bookingsTable.createdAt,
      })
      .from(bookingsTable)
      .leftJoin(servicesTable, eq(bookingsTable.serviceId, servicesTable.id))
      .where(eq(bookingsTable.id, id))
      .limit(1);

    if (!rows[0]) {
      res.status(404).json({ error: "Booking not found" });
      return;
    }
    const b = rows[0];
    res.json({ ...b, createdAt: b.createdAt ? b.createdAt.toISOString() : null });
  } catch (err) {
    req.log.error({ err }, "Failed to get booking");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/bookings/:id", async (req: Request, res: Response) => {
  const paramsParsed = UpdateBookingParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  const bodyParsed = UpdateBookingBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const { id } = paramsParsed.data;
  const updates: Record<string, string | null | undefined> = {};
  if (bodyParsed.data.status !== undefined) updates.status = bodyParsed.data.status;
  if (bodyParsed.data.scheduledDate !== undefined) updates.scheduledDate = bodyParsed.data.scheduledDate;
  if (bodyParsed.data.scheduledTime !== undefined) updates.scheduledTime = bodyParsed.data.scheduledTime;
  if (bodyParsed.data.notes !== undefined) updates.notes = bodyParsed.data.notes;

  try {
    const [updated] = await db
      .update(bookingsTable)
      .set(updates)
      .where(eq(bookingsTable.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Booking not found" });
      return;
    }

    const service = await db
      .select()
      .from(servicesTable)
      .where(eq(servicesTable.id, updated.serviceId))
      .limit(1);

    res.json({
      ...updated,
      serviceName: service[0]?.name ?? "",
      createdAt: updated.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to update booking");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/bookings/:id/checkout", async (req: Request, res: Response) => {
  const parsed = CreateCheckoutSessionParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  const { id } = parsed.data;

  try {
    const rows = await db
      .select({
        id: bookingsTable.id,
        customerName: bookingsTable.customerName,
        customerEmail: bookingsTable.customerEmail,
        serviceId: bookingsTable.serviceId,
        serviceName: servicesTable.name,
        scheduledDate: bookingsTable.scheduledDate,
      })
      .from(bookingsTable)
      .leftJoin(servicesTable, eq(bookingsTable.serviceId, servicesTable.id))
      .where(eq(bookingsTable.id, id))
      .limit(1);

    if (!rows[0]) {
      res.status(404).json({ error: "Booking not found" });
      return;
    }

    const booking = rows[0];
    const result = await createStripeCheckout(booking);

    if (!result.success) {
      res.status(400).json({ error: result.error });
      return;
    }

    res.json({ url: result.url });
  } catch (err) {
    req.log.error({ err }, "Failed to create checkout session");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
