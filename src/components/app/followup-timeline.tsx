"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, MessageSquareReply } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { recordClientReply } from "@/actions/followups";
import type { Followup } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";
import { FollowupStatusBadge } from "./status-badge";
import { ReplyAssistant } from "./reply-assistant";

export function RecordReplyDialog({ followupId, existing }: { followupId: string; existing?: string | null }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(existing ?? "");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <MessageSquareReply /> {existing ? "Modifier la réponse" : "Saisir la réponse du client"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Réponse du client</DialogTitle>
          <DialogDescription>Collez ou résumez la réponse reçue (email, appel, SMS). Elle alimente l&apos;historique et les statistiques.</DialogDescription>
        </DialogHeader>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} maxLength={5000} />
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Annuler</Button>
          <Button
            disabled={pending || !text.trim()}
            onClick={() =>
              start(async () => {
                const res = await recordClientReply(followupId, text);
                if (res.ok) {
                  toast.success(res.message);
                  setOpen(false);
                  router.refresh();
                } else toast.error(res.error);
              })
            }
          >
            {pending && <Loader2 className="animate-spin" />} Enregistrer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function FollowupTimeline({ followups, quoteId, aiAllowed }: { followups: Followup[]; quoteId: string; aiAllowed: boolean }) {
  const [expanded, setExpanded] = useState<string | null>(followups[0]?.id ?? null);
  return (
    <ol className="relative flex flex-col gap-4 border-l border-border pl-5">
      {followups.map((f) => (
        <li key={f.id} className="relative">
          <span className={cn("absolute -left-[26px] top-1.5 size-2.5 rounded-full ring-4 ring-white", f.status === "failed" || f.status === "bounced" ? "bg-danger" : f.client_reply ? "bg-success" : "bg-warning")} />
          <button className="flex w-full items-start justify-between gap-2 text-left cursor-pointer" onClick={() => setExpanded(expanded === f.id ? null : f.id)}>
            <div>
              <p className="text-sm font-medium">{f.subject}</p>
              <p className="text-xs text-muted-foreground">
                {formatDateTime(f.sent_at ?? f.created_at)} · {f.trigger === "automatic" ? `Automatique (étape ${f.step_position})` : "Manuelle"} · {f.recipient}
              </p>
            </div>
            <span className="flex items-center gap-2">
              <FollowupStatusBadge status={f.status} />
              <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", expanded === f.id && "rotate-180")} />
            </span>
          </button>
          {expanded === f.id && (
            <div className="mt-2 flex flex-col gap-2">
              <div className="whitespace-pre-wrap rounded-lg border border-border bg-slate-50 p-3 text-sm">{f.body}</div>
              {f.error && <p className="text-xs text-danger">Erreur : {f.error}</p>}
              {f.client_reply && (
                <div className="rounded-lg border border-green-200 bg-success-soft/40 p-3 text-sm">
                  <p className="mb-1 text-xs font-medium text-green-800">Réponse du client · {formatDateTime(f.replied_at)}</p>
                  <p className="whitespace-pre-wrap">{f.client_reply}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-1">
                <RecordReplyDialog followupId={f.id} existing={f.client_reply} />
                {f.client_reply && (
                  <ReplyAssistant initialMessage={f.client_reply} quoteId={quoteId} aiAllowed={aiAllowed} trigger={<Button variant="ghost" size="sm">Proposer une réponse IA</Button>} />
                )}
              </div>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
