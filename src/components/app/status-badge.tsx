import { Badge } from "@/components/ui/badge";
import { CLIENT_STATUS, FOLLOWUP_STATUS, QUOTE_STATUS } from "@/lib/labels";
import type { ClientStatus, FollowupStatus, QuoteStatus } from "@/lib/types";

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  const s = QUOTE_STATUS[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}
export function ClientStatusBadge({ status }: { status: ClientStatus }) {
  const s = CLIENT_STATUS[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}
export function FollowupStatusBadge({ status }: { status: FollowupStatus }) {
  const s = FOLLOWUP_STATUS[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}
