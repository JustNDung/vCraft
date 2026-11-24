import { describe, expect, it } from "vitest";
import {
  allocationFingerprint,
  makeAllocationReview,
} from "../src/lib/quotation-review";
const quote = () => ({
  id: "quote",
  status: "BIDDING",
  version: 2,
  quantity: 100,
  unit: "chiếc",
  biddingDeadline: "2027-01-01T10:00:00Z",
  deliveryDate: "2027-02-01T00:00:00Z",
  bids: [
    {
      id: "a",
      version: 1,
      unitPrice: 75000,
      quantity: 60,
      completionDate: "2027-01-15",
      notes: "Duyệt mẫu",
      workshop: { id: "w-a", name: "Xưởng A", status: "APPROVED" },
    },
    {
      id: "b",
      version: 3,
      unitPrice: 80000,
      quantity: 50,
      completionDate: "2027-01-16",
      notes: "Đóng hộp",
      workshop: { id: "w-b", name: "Xưởng B", status: "APPROVED" },
    },
  ],
});
describe("Buyer confirmation snapshots", () => {
  it("keeps reviewed quantities, prices, conditions and versions immutable", () => {
    const source = quote();
    const selected = { a: 60, b: 40 };
    const review = makeAllocationReview(source, selected, "one-intent");
    source.bids[0].unitPrice = 90000;
    source.bids[0].notes = "Điều kiện mới";
    source.bids[0].version++;
    selected.a = 50;
    expect(review.total).toBe(100);
    expect(review.price).toBe(7700000);
    expect(review.terms[0]).toMatchObject({
      quantity: 60,
      unitPrice: 75000,
      notes: "Duyệt mẫu",
      version: 1,
    });
    expect(review.payload).toMatchObject({
      version: 2,
      idempotencyKey: "one-intent",
      selections: [
        { bidId: "a", quantity: 60, version: 1 },
        { bidId: "b", quantity: 40, version: 3 },
      ],
    });
  });
  it("detects revised terms, eligibility, request changes and missing selected bids", () => {
    const source = quote();
    const selected = { a: 60, b: 40 };
    const original = allocationFingerprint(source, selected);
    for (const change of [
      (q: ReturnType<typeof quote>) => {
        q.bids[0].unitPrice++;
      },
      (q: ReturnType<typeof quote>) => {
        q.bids[0].workshop.status = "SUSPENDED";
      },
      (q: ReturnType<typeof quote>) => {
        q.biddingDeadline = "2027-01-02T10:00:00Z";
      },
      (q: ReturnType<typeof quote>) => {
        q.version++;
      },
      (q: ReturnType<typeof quote>) => {
        q.bids.pop();
      },
    ]) {
      const updated = quote();
      change(updated);
      expect(allocationFingerprint(updated, selected)).not.toBe(original);
    }
  });
  it("uses stable fingerprints regardless of object key or bid display order", () => {
    const source = quote();
    const reversed = quote();
    reversed.bids.reverse();
    expect(allocationFingerprint(source, { a: 60, b: 40 })).toBe(
      allocationFingerprint(reversed, { b: 40, a: 60 }),
    );
    expect(
      makeAllocationReview(source, { a: 60, b: 40 }, "key-a").signature,
    ).toBe(makeAllocationReview(source, { a: 60, b: 40 }, "key-b").signature);
  });
});
