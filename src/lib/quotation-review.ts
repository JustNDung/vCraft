export function allocationFingerprint(
  quote: any,
  quantities: Record<string, number>,
) {
  return JSON.stringify({
    id: quote.id,
    version: quote.version,
    status: quote.status,
    quantity: quote.quantity,
    unit: quote.unit,
    deadline: new Date(quote.biddingDeadline).toISOString(),
    deliveryDate: new Date(quote.deliveryDate).toISOString(),
    bids: Object.entries(quantities)
      .filter(([, quantity]) => quantity > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, quantity]) => {
        const bid = quote.bids.find((b: any) => b.id === id);
        return bid
          ? {
              id,
              quantity,
              version: bid.version,
              unitPrice: bid.unitPrice,
              completionDate: new Date(bid.completionDate).toISOString(),
              notes: bid.notes,
              workshopId: bid.workshop.id,
              workshopName: bid.workshop.name,
              workshopStatus: bid.workshop.status,
            }
          : { id, quantity, missing: true };
      }),
  });
}

export function makeAllocationReview(
  quote: any,
  quantities: Record<string, number>,
  key: string,
) {
  const terms = quote.bids
    .filter((b: any) => (quantities[b.id] || 0) > 0)
    .map((b: any) => ({
      bidId: b.id as string,
      quantity: quantities[b.id],
      version: b.version as number,
      workshopName: b.workshop.name as string,
      unitPrice: b.unitPrice as number,
      completionDate: new Date(b.completionDate).toISOString(),
      notes: b.notes as string,
    }));
  return {
    signature: allocationFingerprint(quote, quantities),
    quantities: { ...quantities },
    unit: quote.unit as string,
    total: terms.reduce((sum: number, term: any) => sum + term.quantity, 0),
    price: terms.reduce(
      (sum: number, term: any) => sum + term.quantity * term.unitPrice,
      0,
    ),
    terms,
    payload: {
      selections: terms.map((term: any) => ({
        bidId: term.bidId,
        quantity: term.quantity,
        version: term.version,
      })),
      version: quote.version as number,
      idempotencyKey: key,
      confirmed: true as const,
    },
  };
}
export type AllocationReview = ReturnType<typeof makeAllocationReview>;
