// Indian currency formatting (₹1,50,000)
export function formatINR(value, { decimals = 0 } = {}) {
  const n = Number(value || 0);
  const fixed = n.toFixed(decimals);
  const [intPart, decPart] = fixed.split(".");
  const sign = intPart.startsWith("-") ? "-" : "";
  const abs = intPart.replace("-", "");
  // Indian grouping: last 3 digits, then 2s
  let lastThree = abs.slice(-3);
  const rest = abs.slice(0, -3);
  const formatted =
    rest.length > 0
      ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree
      : lastThree;
  return `${sign}₹${formatted}${decPart ? "." + decPart : ""}`;
}

export const CATEGORY_COLORS = {
  "Food & Dining": "#f97316",
  Groceries: "#84cc16",
  Transport: "#06b6d4",
  Shopping: "#ec4899",
  Rent: "#8b5cf6",
  Utilities: "#eab308",
  Healthcare: "#ef4444",
  Education: "#3b82f6",
  Investments: "#10b981",
  Insurance: "#14b8a6",
  Entertainment: "#a855f7",
  Subscriptions: "#f59e0b",
  Travel: "#0ea5e9",
  "Family Expenses": "#d946ef",
  Income: "#22c55e",
  Miscellaneous: "#64748b",
};

export function categoryColor(cat) {
  return CATEGORY_COLORS[cat] || "#64748b";
}
