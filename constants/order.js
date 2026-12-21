// Single source of truth for order statuses. The frontend mirrors these ids.
const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "inProcess",
  "inShipping",
  "delivered",
  "rejected",
];

// Orders in these statuses do not hold stock and do not count as revenue.
const CANCELLED_STATUSES = ["rejected"];

function normalizeOrderStatus(value) {
  if (typeof value !== "string") return null;
  const match = ORDER_STATUSES.find(
    (status) => status.toLowerCase() === value.trim().toLowerCase(),
  );
  return match || null;
}

module.exports = { ORDER_STATUSES, CANCELLED_STATUSES, normalizeOrderStatus };
