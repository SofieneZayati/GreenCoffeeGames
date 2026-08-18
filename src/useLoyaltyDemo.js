import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FREE_COFFEE_COST,
  LOYALTY_UPDATED_EVENT,
  creditReceiptPoints,
  getLoyaltySnapshot,
  getRewardProgress,
  hydrateLoyaltyAccount,
  redeemReward,
} from "./data/loyalty";
import "./styles/loyalty-demo.css";

function setText(node, value) {
  if (node && node.textContent !== value) node.textContent = value;
}

function setButtonText(button, value) {
  if (!button) return;
  const textNode = [...button.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
  if (textNode) {
    const next = `${value} `;
    if (textNode.nodeValue !== next) textNode.nodeValue = next;
  } else if (button.firstChild) {
    button.insertBefore(document.createTextNode(`${value} `), button.firstChild);
  } else {
    button.appendChild(document.createTextNode(value));
  }
}

function activityLabel(entry, fr) {
  if (entry.type === "redeem") return fr ? "Café offert utilisé" : "Free coffee redeemed";
  if (entry.type === "receipt") return fr ? `Ticket ${entry.sourceId} scanné` : `Receipt ${entry.sourceId} scanned`;
  return fr ? `Commande ${entry.sourceId}` : `Order ${entry.sourceId}`;
}

function activityDate(entry, fr) {
  const date = new Date(entry.createdAt);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(fr ? "fr-TN" : "en-TN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

function buildActivitySection(root, profile, fr) {
  const rewardsHero = root.querySelector(".rewards-hero");
  if (!rewardsHero) return;
  const signature = `${profile.points}:${(profile.history || []).slice(0, 4).map((entry) => `${entry.id}:${entry.points}`).join("|")}:${fr}`;
  let section = root.querySelector("[data-live-loyalty-activity]");
  if (!section) {
    section = document.createElement("section");
    section.className = "live-loyalty-activity";
    section.dataset.liveLoyaltyActivity = "true";
    const receiptSync = root.querySelector(".receipt-sync");
    (receiptSync || rewardsHero).insertAdjacentElement("afterend", section);
  }
  if (section.dataset.signature === signature) return;
  section.dataset.signature = signature;
  section.replaceChildren();

  const header = document.createElement("header");
  const headingWrap = document.createElement("div");
  const eyebrow = document.createElement("span");
  eyebrow.textContent = fr ? "POINTS EN DIRECT" : "LIVE POINTS";
  const title = document.createElement("h3");
  title.textContent = fr ? "Activité récente" : "Recent activity";
  const balance = document.createElement("strong");
  balance.textContent = `${profile.points.toLocaleString(fr ? "fr-TN" : "en-TN")} pts`;
  headingWrap.append(eyebrow, title);
  header.append(headingWrap, balance);
  section.append(header);

  const list = document.createElement("div");
  list.className = "live-loyalty-list";
  const history = (profile.history || []).slice(0, 4);
  if (!history.length) {
    const empty = document.createElement("p");
    empty.textContent = fr ? "Vos prochains achats apparaîtront ici." : "Your next purchases will appear here.";
    list.append(empty);
  } else {
    history.forEach((entry) => {
      const row = document.createElement("article");
      const points = document.createElement("b");
      points.className = Number(entry.points) < 0 ? "spent" : "earned";
      points.textContent = `${Number(entry.points) > 0 ? "+" : ""}${Number(entry.points).toLocaleString(fr ? "fr-TN" : "en-TN")} pts`;
      const copy = document.createElement("span");
      const label = document.createElement("strong");
      label.textContent = activityLabel(entry, fr);
      const meta = document.createElement("small");
      meta.textContent = activityDate(entry, fr);
      copy.append(label, meta);
      row.append(points, copy);
      list.append(row);
    });
  }
  section.append(list);
}

function syncCustomerLoyaltyDom(root, account) {
  if (!root || !account || account.id === "table-guest") return;
  const portal = root.querySelector(".customer-portal");
  const fr = portal?.getAttribute("lang") === "fr";
  const profile = getLoyaltySnapshot(account.id, { points: account.points, tier: account.tier });
  const reward = getRewardProgress(profile.points, FREE_COFFEE_COST);
  const pointsText = profile.points.toLocaleString(fr ? "fr-TN" : "en-TN");
  const nextText = reward.ready
    ? (fr ? "Vous avez assez de points pour un café offert." : "You have enough points for a free coffee.")
    : (fr ? `Plus que ${reward.remaining.toLocaleString("fr-TN")} points avant votre prochain café offert.` : `${reward.remaining.toLocaleString("en-TN")} points until your next free coffee.`);

  setText(root.querySelector(".rewards-hero h2"), pointsText);
  setText(root.querySelector(".rewards-hero p"), nextText);
  setText(root.querySelector(".rewards-card-art i"), `•••• ${pointsText}`);
  const heroProgress = root.querySelector(".rewards-hero .progress-track > span");
  if (heroProgress) heroProgress.style.width = `${reward.progress}%`;

  const banner = root.querySelector(".customer-reward-banner");
  if (banner) {
    setText(banner.querySelector("div > strong"), reward.ready ? (fr ? "Votre café offert est prêt" : "Your free coffee is ready") : nextText);
    setText(banner.querySelector("div > span"), fr ? `${pointsText} points disponibles.` : `${pointsText} points available.`);
    const bannerProgress = banner.querySelector(".progress-track > span");
    if (bannerProgress) bannerProgress.style.width = `${reward.progress}%`;
  }

  const firstReward = root.querySelector(".reward-grid article:first-child");
  if (firstReward) {
    const badge = firstReward.querySelector(".badge");
    const button = firstReward.querySelector("button");
    const alreadyAdded = /ADDED|AJOUTÉ/.test(badge?.textContent || "");
    if (!alreadyAdded && !reward.ready) {
      setText(badge, fr ? `${reward.remaining.toLocaleString("fr-TN")} PTS RESTANTS` : `${reward.remaining.toLocaleString("en-TN")} PTS TO GO`);
      setButtonText(button, fr ? "Encore quelques points" : "Keep earning points");
      if (button) {
        button.disabled = true;
        button.setAttribute("aria-disabled", "true");
      }
    } else if (!alreadyAdded && reward.ready && button) {
      button.disabled = false;
      button.removeAttribute("aria-disabled");
    }
  }

  buildActivitySection(root, profile, fr);
}

function latestFlash(account) {
  if (!account || account.id === "table-guest" || typeof window === "undefined") return null;
  const profile = getLoyaltySnapshot(account.id, { points: account.points, tier: account.tier });
  const entry = profile.history?.[0];
  if (!entry) return null;
  const createdAt = new Date(entry.createdAt).getTime();
  if (!createdAt || Date.now() - createdAt > 15 * 60_000) return null;
  const seenKey = `green-loyalty-seen-${account.id}`;
  if (window.sessionStorage.getItem(seenKey) === entry.id) return null;
  window.sessionStorage.setItem(seenKey, entry.id);
  return entry;
}

export function useLoyaltyDemo(account) {
  const rootRef = useRef(null);
  const [version, setVersion] = useState(0);
  const [flash, setFlash] = useState(null);
  const liveAccount = useMemo(() => hydrateLoyaltyAccount(account), [account, version]);

  useEffect(() => {
    const refresh = () => setVersion((current) => current + 1);
    window.addEventListener(LOYALTY_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(LOYALTY_UPDATED_EVENT, refresh);
  }, []);

  useEffect(() => {
    const next = latestFlash(liveAccount);
    if (!next) return undefined;
    setFlash(next);
    const timer = window.setTimeout(() => setFlash(null), 4200);
    return () => window.clearTimeout(timer);
  }, [liveAccount.id, version]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const sync = () => syncCustomerLoyaltyDom(root, liveAccount);
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["lang"] });
    return () => observer.disconnect();
  }, [liveAccount.id, liveAccount.points, liveAccount.tier, version]);

  const onClickCapture = useCallback((event) => {
    if (!account || account.id === "table-guest") return;
    const button = event.target.closest?.("button");
    if (!button || !rootRef.current?.contains(button)) return;
    const label = button.textContent?.trim() || "";

    if (/Add reward to next order|Ajouter à la prochaine commande/i.test(label)) {
      window.setTimeout(() => redeemReward(account.id, { id: "free-coffee", label: "Free coffee", cost: FREE_COFFEE_COST }), 0);
      return;
    }

    if (button.closest(".cx-receipt-scanner") && /Scan receipt|Scanner le ticket/i.test(label)) {
      window.setTimeout(() => creditReceiptPoints(account.id, "GC-1052", 120), 1150);
    }
  }, [account]);

  return { account: liveAccount, rootRef, onClickCapture, flash };
}
