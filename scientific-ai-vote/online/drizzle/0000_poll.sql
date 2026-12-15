CREATE TABLE poll_counts (
 day TEXT NOT NULL,
 field TEXT NOT NULL,
 metric TEXT NOT NULL,
 item TEXT NOT NULL,
 n INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY (day, field, metric, item)
);
--> statement-breakpoint
CREATE TABLE poll_receipts (
 id TEXT PRIMARY KEY NOT NULL,
 expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX poll_expiry ON poll_receipts (expires);
