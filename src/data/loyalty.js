const STORAGE_KEY = "green-os-loyalty-v1";
export const LOYALTY_UPDATED_EVENT = "green-loyalty-updated";
export const FREE_COFFEE_COST = 1000;

const defaultCustomerHistory = [
  {
    id: "legacy-GC-1021",
    type: "earn",
    sourceId: "GC-1021",
    points: 160,
    label: "Iced coffee + Tiramisu",
    createdAt: "2026-07-08T17:30:00.000Z",
  },
  {
    id: "legacy-GC-0987",
    type: "earn",
    sourceId: "GC-0987",
    points: 100,
    label: "Green Coffee Games juice",
    createdAt: "2026-07-02T15:10:00.000Z",
  },
];

function tierFromLifetimePoints(points) {
  const total = Number(points || 0);
  if (total >= 3000) return "VIP";
  if (total >= 1000) return "Gold";
  if (total >= 500) return "Silver";
  return "Bronze";
}

function readState() {
  if (typeof window === "undefined") return {};
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

function writeState(state) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(LOYALTY_UPDATED_EVENT));
  } catch {
    // The demo still works if browser storage is disabled.
  }
}

function defaultProfile(accountId, defaults = {}) {
  const startingPoints = Number(defaults.points ?? (accountId === "customer" ? 1280 : 0));
  return {
    points: startingPoints,
    lifetimePoints: startingPoints,
    tier: defaults.tier || tierFromLifetimePoints(startingPoints),
    history: accountId === "customer" ? defaultCustomerHistory : [],
  };
}

function profileFor(state, accountId, defaults = {}) {
  const fallback = defaultProfile(accountId, defaults);
  const saved = state[accountId];
  if (!saved || typeof saved !== "object") return fallback;
  const points = Number(saved.points ?? fallback.points);
  const lifetimePoints = Number(saved.lifetimePoints ?? Math.max(points, fallback.lifetimePoints));
  return {
    ...fallback,
    ...saved,
    points,
    lifetimePoints,
    tier: saved.tier || defaults.tier || tierFromLifetimePoints(lifetimePoints),
    history: Array.isArray(saved.history) ? saved.history : fallback.history,
  };
}

export function getLoyaltySnapshot(accountId, defaults = {}) {
  if (!accountId || accountId === "table-guest") return defaultProfile(accountId, defaults);
  return profileFor(readState(), accountId, defaults);
}

export function hydrateLoyaltyAccount(account) {
  if (!account || account.role !== "customer" || account.id === "table-guest") return account;
  const profile = getLoyaltySnapshot(account.id, { points: account.points, tier: account.tier });
  return { ...account, points: profile.points, tier: profile.tier, loyaltyHistory: profile.history };
}

export function getRewardProgress(points, cost = FREE_COFFEE_COST) {
  const balance = Math.max(0, Number(points || 0));
  const rewardCost = Math.max(1, Number(cost || FREE_COFFEE_COST));
  const ready = balance >= rewardCost;
  return {
    ready,
    remaining: ready ? 0 : rewardCost - balance,
    progress: ready ? 100 : Math.min(100, (balance / rewardCost) * 100),
  };
}

export function awardOrderPoints(order) {
  const accountId = order?.customerId;
  if (!accountId || accountId === "table-guest") return null;
  const state = readState();
  const profile = profileFor(state, accountId);
  const history = Array.isArray(profile.history) ? profile.history : [];
  if (history.some((entry) => entry.sourceId === order.id)) {
    const existing = history.find((entry) => entry.sourceId === order.id);
    return { awarded: false, pointsEarned: Number(existing?.points || 0), balance: profile.points, tier: profile.tier };
  }

  const pointsEarned = Math.max(0, Math.round(Number(order.total || 0) * 10));
  if (!pointsEarned) return null;
  const lifetimePoints = profile.lifetimePoints + pointsEarned;
  const next = {
    ...profile,
    points: profile.points + pointsEarned,
    lifetimePoints,
    tier: tierFromLifetimePoints(lifetimePoints),
    history: [
      {
        id: `order-${order.id}`,
        type: "earn",
        sourceId: order.id,
        points: pointsEarned,
        label: order.items?.join(" + ") || "Café purchase",
        total: Number(order.total || 0),
        createdAt: new Date().toISOString(),
      },
      ...history,
    ].slice(0, 40),
  };
  writeState({ ...state, [accountId]: next });
  return { awarded: true, pointsEarned, balance: next.points, tier: next.tier };
}

export function creditReceiptPoints(accountId, receiptId, points = 120) {
  if (!accountId || accountId === "table-guest") return null;
  const state = readState();
  const profile = profileFor(state, accountId);
  const history = Array.isArray(profile.history) ? profile.history : [];
  if (history.some((entry) => entry.sourceId === receiptId)) {
    return { awarded: false, pointsEarned: 0, balance: profile.points, tier: profile.tier };
  }
  const pointsEarned = Math.max(0, Math.round(Number(points || 0)));
  const lifetimePoints = profile.lifetimePoints + pointsEarned;
  const next = {
    ...profile,
    points: profile.points + pointsEarned,
    lifetimePoints,
    tier: tierFromLifetimePoints(lifetimePoints),
    history: [
      {
        id: `receipt-${receiptId}`,
        type: "receipt",
        sourceId: receiptId,
        points: pointsEarned,
        label: "Receipt scan",
        createdAt: new Date().toISOString(),
      },
      ...history,
    ].slice(0, 40),
  };
  writeState({ ...state, [accountId]: next });
  return { awarded: true, pointsEarned, balance: next.points, tier: next.tier };
}

export function redeemReward(accountId, { id = "free-coffee", label = "Free coffee", cost = FREE_COFFEE_COST } = {}) {
  if (!accountId || accountId === "table-guest") return { ok: false, reason: "guest" };
  const state = readState();
  const profile = profileFor(state, accountId);
  const rewardCost = Math.max(1, Math.round(Number(cost || FREE_COFFEE_COST)));
  if (profile.points < rewardCost) return { ok: false, reason: "insufficient", balance: profile.points };
  const now = new Date().toISOString();
  const next = {
    ...profile,
    points: profile.points - rewardCost,
    history: [
      {
        id: `reward-${id}-${Date.now()}`,
        type: "redeem",
        sourceId: `reward:${id}:${Date.now()}`,
        points: -rewardCost,
        label,
        createdAt: now,
      },
      ...(profile.history || []),
    ].slice(0, 40),
  };
  writeState({ ...state, [accountId]: next });
  return { ok: true, pointsSpent: rewardCost, balance: next.points, tier: next.tier };
}
