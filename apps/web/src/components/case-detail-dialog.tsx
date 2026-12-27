import { Button } from "@midubot/ui/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@midubot/ui/components/ui/dialog";
import type { ReactNode } from "react";

import { DefinitionList, IdValue } from "@/components/definition-list";
import { ToneBadge } from "@/components/tone-badge";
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
          <span translate="no" className="font-mono text-xs">
            {shortId(item.resolvedBy, 6, 4)}
          </span>
        </>
      ) : null}
      {item.resolvedAt ? (
        <span className="text-muted-foreground block text-xs">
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
        <ToneBadge tone="warning">Pendiente</ToneBadge>
      ) : (
        <span className="text-danger-subtle-foreground">
          {item.promptError}
        </span>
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
      isOpen={item !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      size="2xl"
    >
      {item && labelInfo && resolution ? (
        <>
          <DialogHeader>
            <DialogTitle>
              Caso #{item.id} · {SOURCE_LABELS[item.source] ?? item.source}
            </DialogTitle>
            <DialogDescription>
              Registrado el {formatDateTime(item.createdAt)}
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <ToneBadge tone={labelInfo.tone}>{labelInfo.label}</ToneBadge>
              <ToneBadge tone={resolution.tone}>{resolution.label}</ToneBadge>
              <span className="text-muted-foreground text-sm tabular-nums">
                Confianza {formatPercent(item.confidence)}
              </span>
              {item.promptPending ? (
                <ToneBadge tone="warning">Prompt pendiente</ToneBadge>
              ) : null}
            </div>

            <div>
              <p className="text-muted-foreground text-sm font-semibold">
                Contenido del mensaje
              </p>
              <pre className="bg-muted mt-2 max-h-64 overflow-auto rounded-lg p-4 font-sans text-sm break-words whitespace-pre-wrap">
                {item.content}
              </pre>
            </div>

            <div>
              <p className="text-muted-foreground text-sm font-semibold">
                Motivo
              </p>
              <p className="mt-2 text-sm text-pretty">
                {item.reason ?? "Sin motivo registrado"}
              </p>
            </div>

            <div>
              <p className="text-muted-foreground text-sm font-semibold">
                Detalles
              </p>
              <DefinitionList items={buildDetailItems(item)} />
            </div>

            <div className="flex justify-end">
              <Button intent="outline" size="sm" onPress={onClose}>
                Cerrar
              </Button>
            </div>
          </DialogBody>
        </>
      ) : null}
    </Dialog>
  );
};
