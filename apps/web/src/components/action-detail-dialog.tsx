import { Button, Chip, Modal, Typography } from "@heroui/react";

import { DefinitionList, IdValue } from "@/components/definition-list";
import { formatDateTime, formatJson } from "@/lib/format";
import { actionTypeLabel, actionTypeTone, toneColor } from "@/lib/labels";
import type { ActionItem } from "@/lib/types";

export const ActionDetailDialog = ({
  item,
  onClose,
}: {
  item: ActionItem | null;
  onClose: () => void;
}) => (
  <Modal.Backdrop
    isOpen={item !== null}
    onOpenChange={(isOpen) => {
      if (!isOpen) {
        onClose();
      }
    }}
  >
    <Modal.Container size="lg">
      <Modal.Dialog className="sm:max-w-4xl">
        <Modal.CloseTrigger />
        {item ? (
          <>
            <Modal.Header>
              <Modal.Heading>Acción #{item.id}</Modal.Heading>
              <Typography type="body-sm" color="muted">
                {actionTypeLabel(item.actionType)} ·{" "}
                {formatDateTime(item.createdAt)}
              </Typography>
            </Modal.Header>

            <Modal.Body className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Chip
                  color={toneColor(actionTypeTone(item.actionType))}
                  size="sm"
                >
                  {actionTypeLabel(item.actionType)}
                </Chip>
                <span className="text-muted text-sm">
                  {item.executorId
                    ? "Acción manual"
                    : "Acción automática del bot"}
                </span>
              </div>

              <div>
                <p className="text-muted text-sm font-semibold">Motivo</p>
                <p className="mt-2 text-sm text-pretty">
                  {item.reason ?? "Sin motivo registrado"}
                </p>
              </div>

              <div>
                <p className="text-muted text-sm font-semibold">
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
                        <span className="text-muted">Automático (bot)</span>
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
                <p className="text-muted text-sm font-semibold">
                  Detalle adicional
                </p>
                {item.detail ? (
                  <pre className="bg-default mt-2 max-h-56 overflow-auto rounded-lg p-4 font-mono text-xs break-words whitespace-pre-wrap">
                    {formatJson(item.detail)}
                  </pre>
                ) : (
                  <p className="text-muted mt-2 text-sm">
                    Sin detalle adicional
                  </p>
                )}
              </div>
            </Modal.Body>
          </>
        ) : null}
        <Modal.Footer>
          <Button slot="close" variant="outline" size="sm">
            Cerrar
          </Button>
        </Modal.Footer>
      </Modal.Dialog>
    </Modal.Container>
  </Modal.Backdrop>
);
