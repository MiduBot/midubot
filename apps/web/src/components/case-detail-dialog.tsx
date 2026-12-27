import { Badge } from "@midubot/ui/components/badge";
import {
  Dialog,
  DialogBody,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@midubot/ui/components/dialog";
import type { ReactNode } from "react";

import { DefinitionList, IdValue } from "@/components/definition-list";
import { formatDateTime, formatPercent, shortId } from "@/lib/format";
import { platformLabel } from "@/lib/hash";
import {
  caseActionText,
  caseLabel,
  RESOLUTION_LABELS,
  resolutionInfo,
  SOURCE_LABELS,
} from "@/lib/labels";
import type { CaseItem } from "@/lib/types";

const caseFeedbackText = (action: string | null): string | null => {
  if (!action) {
    return null;
  }
  if (action === "confirm") {
    return "Confirmado";
  }
  if (action === "correct") {
    return "Corregido";
  }
  return action;
};

const resolutionValue = (item: CaseItem): ReactNode => {
  if (!item.resolved) {
    return <span className="text-muted-foreground">Pendiente de revisión</span>;
  }
  const actionLabel = item.resolvedAction
    ? (RESOLUTION_LABELS[item.resolvedAction] ?? item.resolvedAction)
    : "Resuelto";
  return (
    <span>
      {actionLabel}
      {item.resolvedBy ? (
        <>
          {" "}
          por{" "}
          <span translate="no" className="text-micro font-mono">
            {shortId(item.resolvedBy, 6, 4)}
          </span>
        </>
      ) : null}
      {item.resolvedAt ? (
        <span className="text-micro text-muted-foreground block">
          {formatDateTime(item.resolvedAt)}
        </span>
      ) : null}
    </span>
  );
};

const buildDetailItems = (item: CaseItem) => {
  const items: { label: string; value: ReactNode }[] = [
    { label: "Acción", value: caseActionText(item) },
    {
      label: "Autor",
      value: <IdValue value={item.authorId} label="Copiar ID de autor" />,
    },
    {
      label: "Canal",
      value: <IdValue value={item.channelId} label="Copiar ID de canal" />,
    },
    {
      label: "Mensaje",
      value: <IdValue value={item.messageId} label="Copiar ID de mensaje" />,
    },
    {
      label: "Timeout hasta",
      value: item.timeoutUntilMs
        ? formatDateTime(new Date(item.timeoutUntilMs).toISOString())
        : "No aplica",
    },
    {
      label: "Resolución",
      value: resolutionValue(item),
    },
  ];

  if (item.source === "ai-mod") {
    items.splice(1, 0, {
      label: "Plataforma",
      value: platformLabel(item.platform),
    });
  }

  const feedbackText = caseFeedbackText(item.feedbackAction);
  if (feedbackText) {
    items.push({ label: "Feedback", value: feedbackText });
  }

  if (item.promptPending || item.promptError) {
    items.push({
      label: "Prompt de aprendizaje",
      value: item.promptPending ? (
        <Badge tone="warning">Pendiente</Badge>
      ) : (
        <span className="text-danger">{item.promptError}</span>
      ),
    });
  }

  return items;
};

export const CaseDetailDialog = ({
  item,
  onClose,
}: {
  item: CaseItem | null;
  onClose: () => void;
}) => {
  const labelInfo = item ? caseLabel(item.label) : null;
  const resolution = item ? resolutionInfo(item) : null;

  return (
    <Dialog
      open={item !== null}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      {item && labelInfo && resolution ? (
        <DialogContent>
          <DialogHeader>
            <div className="min-w-0">
              <DialogTitle>
                Caso #{item.id} · {SOURCE_LABELS[item.source] ?? item.source}
              </DialogTitle>
              <DialogDescription>
                Registrado el {formatDateTime(item.createdAt)}
              </DialogDescription>
            </div>
            <DialogCloseButton />
          </DialogHeader>

          <DialogBody>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={labelInfo.tone}>{labelInfo.label}</Badge>
              <Badge tone={resolution.tone}>{resolution.label}</Badge>
              <span className="text-meta text-muted-foreground tabular-nums">
                Confianza {formatPercent(item.confidence)}
              </span>
              {item.promptPending ? (
                <Badge tone="warning">Prompt pendiente</Badge>
              ) : null}
            </div>

            <div className="mt-4">
              <p className="detail-label">Contenido del mensaje</p>
              <pre className="evidence mt-2 max-h-64 font-sans">
                {item.content}
              </pre>
            </div>

            <div className="mt-4">
              <p className="detail-label">Motivo</p>
              <p className="text-meta text-foreground mt-2 text-pretty">
                {item.reason ?? "Sin motivo registrado"}
              </p>
            </div>

            <div className="mt-5">
              <p className="detail-label">Detalles</p>
              <DefinitionList items={buildDetailItems(item)} />
            </div>
          </DialogBody>
        </DialogContent>
      ) : null}
    </Dialog>
  );
};
