import { Button } from "@midubot/ui/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@midubot/ui/components/ui/dialog";

import { DefinitionList, IdValue } from "@/components/definition-list";
import { ToneBadge } from "@/components/tone-badge";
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
    isOpen={item !== null}
    onOpenChange={(isOpen) => {
      if (!isOpen) {
        onClose();
      }
    }}
    size="2xl"
  >
    {item ? (
      <>
        <DialogHeader>
          <DialogTitle>Acción #{item.id}</DialogTitle>
          <DialogDescription>
            {actionTypeLabel(item.actionType)} ·{" "}
            {formatDateTime(item.createdAt)}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <ToneBadge tone={actionTypeTone(item.actionType)}>
              {actionTypeLabel(item.actionType)}
            </ToneBadge>
            <span className="text-muted-foreground text-sm">
              {item.executorId ? "Acción manual" : "Acción automática del bot"}
            </span>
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
              Datos de la acción
            </p>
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

          <div>
            <p className="text-muted-foreground text-sm font-semibold">
              Detalle adicional
            </p>
            {item.detail ? (
              <pre className="bg-muted mt-2 max-h-56 overflow-auto rounded-lg p-4 font-mono text-xs break-words whitespace-pre-wrap">
                {formatJson(item.detail)}
              </pre>
            ) : (
              <p className="text-muted-foreground mt-2 text-sm">
                Sin detalle adicional
              </p>
            )}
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
