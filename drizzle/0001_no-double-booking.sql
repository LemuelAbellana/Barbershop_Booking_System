CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint
-- One barber can't have two overlapping bookings, whatever the app does.
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_no_overlap"
  EXCLUDE USING gist (
    "barber_id" WITH =,
    "date" WITH =,
    int4range("start_min", "start_min" + "duration_min") WITH &&
  ) WHERE ("status" <> 'cancelled');
