import type { Followup, Quote } from "@/lib/types";

export interface MonthPoint {
  key: string; // YYYY-MM
  label: string;
  envoyes: number;
  acceptes: number;
  refuses: number;
  relances: number;
}

export interface Stats {
  sentCount: number;
  pendingCount: number;
  pendingAmount: number;
  acceptedCount: number;
  acceptedAmount: number;
  refusedCount: number;
  acceptedAfterFollowupCount: number;
  acceptedAfterFollowupAmount: number;
  followupsSent: number;
  followedUpQuotes: number;
  respondedAfterFollowup: number;
  responseRate: number | null; // %
  conversionRate: number | null; // %
  months: MonthPoint[];
}

const OPEN = new Set(["sent", "pending", "followed_up"]);
const DELIVERED = new Set(["sent", "delivered"]);

function monthKeys(count: number, now: Date) {
  const keys: { key: string; label: string }[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    keys.push({
      key: d.toISOString().slice(0, 7),
      label: new Intl.DateTimeFormat("fr-FR", { month: "short", year: "2-digit", timeZone: "UTC" }).format(d),
    });
  }
  return keys;
}

/**
 * Indicateurs calculés exclusivement à partir des données saisies.
 * « Accepté après relance » = devis accepté dont au moins une relance a été envoyée
 * AVANT le passage au statut accepté. Ce n'est pas un encaissement.
 */
export function computeStats(
  quotes: Pick<Quote, "id" | "status" | "amount" | "sent_at" | "status_changed_at">[],
  followups: Pick<Followup, "quote_id" | "status" | "created_at" | "client_reply">[],
  monthsCount = 6,
  now = new Date(),
): Stats {
  const sentFollowups = followups.filter((f) => DELIVERED.has(f.status));
  const firstFollowupByQuote = new Map<string, string>();
  for (const f of sentFollowups) {
    const prev = firstFollowupByQuote.get(f.quote_id);
    if (!prev || f.created_at < prev) firstFollowupByQuote.set(f.quote_id, f.created_at);
  }
  const repliedQuotes = new Set(followups.filter((f) => f.client_reply).map((f) => f.quote_id));

  let sentCount = 0,
    pendingCount = 0,
    pendingAmount = 0,
    acceptedCount = 0,
    acceptedAmount = 0,
    refusedCount = 0,
    aafCount = 0,
    aafAmount = 0,
    respondedAfterFollowup = 0;

  for (const q of quotes) {
    const amount = Number(q.amount) || 0;
    if (q.sent_at) sentCount++;
    if (OPEN.has(q.status)) {
      pendingCount++;
      pendingAmount += amount;
    }
    if (q.status === "accepted") {
      acceptedCount++;
      acceptedAmount += amount;
    }
    if (q.status === "refused") refusedCount++;
    const first = firstFollowupByQuote.get(q.id);
    if (first) {
      const decidedAfter = (q.status === "accepted" || q.status === "refused") && q.status_changed_at > first;
      if (q.status === "accepted" && q.status_changed_at > first) {
        aafCount++;
        aafAmount += amount;
      }
      if (decidedAfter || repliedQuotes.has(q.id)) respondedAfterFollowup++;
    }
  }

  const months = monthKeys(monthsCount, now).map(({ key, label }) => ({ key, label, envoyes: 0, acceptes: 0, refuses: 0, relances: 0 }));
  const byKey = new Map(months.map((m) => [m.key, m]));
  for (const q of quotes) {
    if (q.sent_at) {
      const m = byKey.get(q.sent_at.slice(0, 7));
      if (m) m.envoyes++;
    }
    if (q.status === "accepted" || q.status === "refused") {
      const m = byKey.get(q.status_changed_at.slice(0, 7));
      if (m) {
        if (q.status === "accepted") m.acceptes++;
        else m.refuses++;
      }
    }
  }
  for (const f of sentFollowups) {
    const m = byKey.get(f.created_at.slice(0, 7));
    if (m) m.relances++;
  }

  const followedUpQuotes = firstFollowupByQuote.size;
  return {
    sentCount,
    pendingCount,
    pendingAmount,
    acceptedCount,
    acceptedAmount,
    refusedCount,
    acceptedAfterFollowupCount: aafCount,
    acceptedAfterFollowupAmount: aafAmount,
    followupsSent: sentFollowups.length,
    followedUpQuotes,
    respondedAfterFollowup,
    responseRate: followedUpQuotes ? Math.round((respondedAfterFollowup / followedUpQuotes) * 100) : null,
    conversionRate: sentCount ? Math.round((acceptedCount / sentCount) * 100) : null,
    months,
  };
}
