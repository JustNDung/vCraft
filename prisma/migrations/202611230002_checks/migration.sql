ALTER TABLE "Workshop" ADD CONSTRAINT "workshop_coordinates" CHECK ("latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180), ADD CONSTRAINT "positive_capacity" CHECK ("capacity" > 0);
ALTER TABLE "WorkshopOpeningHours" ADD CONSTRAINT "daily_interval" CHECK ("weekday" BETWEEN 0 AND 6 AND "openMinute" >= 0 AND "closeMinute" <= 1440 AND "openMinute" < "closeMinute");
ALTER TABLE "QuoteRequest" ADD CONSTRAINT "request_quantity_dates" CHECK ("quantity" > 0 AND "deliveryDate" > "biddingDeadline"), ADD CONSTRAINT "request_budget" CHECK (COALESCE("budgetMin",0) >= 0 AND COALESCE("budgetMax","budgetMin",0) >= COALESCE("budgetMin",0));
ALTER TABLE "Bid" ADD CONSTRAINT "positive_bid_terms" CHECK ("quantity" > 0 AND "unitPrice" > 0);
ALTER TABLE "FulfillmentAllocation" ADD CONSTRAINT "positive_allocation_terms" CHECK ("quantity" > 0 AND "unitPrice" > 0);
ALTER TABLE "ProductionBatch" ADD CONSTRAINT "batch_quantity_and_dates" CHECK ("quantity" > 0 AND ("completedAt" IS NULL OR "completedAt" >= "startedAt"));
ALTER TABLE "ProductionMilestone" ADD CONSTRAINT "positive_position" CHECK ("position" > 0);
CREATE INDEX "NewsPost_published_date" ON "NewsPost" ("published", "archived", "pinned", "publishedAt");
CREATE INDEX "ProductionBatch_workshop_date" ON "ProductionBatch" ("workshopId", "createdAt");
