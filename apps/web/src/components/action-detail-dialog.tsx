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

import { DefinitionList, IdValue } from "@/components/definition-list";
import { formatDateTime, formatJson } from "@/lib/format";
import { actionTypeLabel, actionTypeTone } from "@/lib/labels";
import type { ActionItem } from "@/lib/types";

export const ActionDetailDialog = ({
  item,
  onClose,
}: {
  item: ActionItem | null;
  onClose: () => void;
}) => (
  <Dialog
    open={item !== null}
    onOpenChange={(open) => (open ? undefined : onClose())}
  >
    {item ? (
      <DialogContent>
        <DialogHeader>
          <div className="min-w-0">
            <DialogTitle>Acción #{item.id}</DialogTitle>
            <DialogDescription>
              {actionTypeLabel(item.actionType)} ·{" "}
              {formatDateTime(item.createdAt)}
            </DialogDescription>
          </div>
          <DialogCloseButton />
        </DialogHeader>

        <DialogBody>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={actionTypeTone(item.actionType)}>
              {actionTypeLabel(item.actionType)}
            </Badge>
            <span className="text-meta text-muted-foreground">
              {item.executorId ? "Acción manual" : "Acción automática del bot"}
            </span>
          </div>

          <div className="mt-4">
            <p className="detail-label">Motivo</p>
            <p className="text-meta text-foreground mt-2 text-pretty">
              {item.reason ?? "Sin motivo registrado"}
            </p>
          </div>

          <div className="mt-5">
            <p className="detail-label">Datos de la acción</p>
            <DefinitionList
              items={[
                {
                  label: "Usuario objetivo",
                  value: (
                    <IdValue
                      value={item.targetUserId}
                      label="Copiar ID del objetivo"
                    />
                  ),
                },
                {
                  label: "Ejecutor",
                  value: item.executorId ? (
                    <IdValue
                      value={item.executorId}
                      label="Copiar ID del ejecutor"
                    />
                  ) : (
                    <span className="text-muted-foreground">
                      Automático (bot)
                    </span>
                  ),
                },
                {
                  label: "Fecha",
                  value: formatDateTime(item.createdAt),
                },
              ]}
            />
          </div>

          <div className="mt-5">
            <p className="detail-label">Detalle adicional</p>
            {item.detail ? (
              <pre className="evidence text-meta mt-2 max-h-56 font-mono">
                {formatJson(item.detail)}
              </pre>
            ) : (
              <p className="text-meta text-muted-foreground mt-2">
                Sin detalle adicional
              </p>
            )}
          </div>
        </DialogBody>
      </DialogContent>
    ) : null}
  </Dialog>
);
