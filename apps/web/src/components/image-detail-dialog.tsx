import { ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import { Button, buttonStyles } from "@midubot/ui/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@midubot/ui/components/ui/dialog";

import {
  BitGrid,
  ColorSignature,
  ImagePreview,
} from "@/components/fingerprint";
import { CopyButton } from "@/components/search-field";
import { formatDateTime, formatDimensions } from "@/lib/format";
import type { ImageRecord } from "@/lib/types";

export const ImageDetailDialog = ({
  image,
  onClose,
}: {
  image: ImageRecord | null;
  onClose: () => void;
}) => {
  const bitHashes: [string, string | null][] = image
    ? [
        ["dHash", image.hash],
        ["pHash", image.phash],
        ["aHash", image.ahash],
      ]
    : [];

  return (
    <Dialog
      isOpen={image !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      size="3xl"
    >
      {image ? (
        <>
          <DialogHeader>
            <DialogTitle
              translate="no"
              className="line-clamp-2 break-all"
              title={image.name}
            >
              {image.name}
            </DialogTitle>
            <DialogDescription>
              Imagen #{image.id} · {formatDimensions(image.width, image.height)}{" "}
              · {formatDateTime(image.createdAt)}
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-4">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="min-w-0 space-y-3">
                <div className="bg-secondary aspect-[4/3] w-full overflow-hidden rounded-lg">
                  <ImagePreview
                    url={image.url}
                    colorSig={image.colorSig}
                    fit="contain"
                  />
                </div>
                <div>
                  <p className="text-muted-foreground text-sm font-semibold">
                    URL original
                  </p>
                  <div className="mt-2 flex items-start gap-1">
                    <code className="bg-muted min-w-0 flex-1 rounded-lg p-3 font-mono text-xs break-all">
                      {image.url}
                    </code>
                    <CopyButton value={image.url} label="Copiar URL original" />
                  </div>
                  <a
                    href={image.url}
                    target="_blank"
                    rel="noreferrer"
                    className={`${buttonStyles({ intent: "outline", size: "sm" })} mt-2`}
                  >
                    Abrir URL original
                    <ArrowTopRightOnSquareIcon aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="min-w-0 space-y-5">
                <div>
                  <p className="text-muted-foreground text-sm font-semibold">
                    Huellas perceptuales
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-3">
                    <BitGrid hash={image.hash} label="dHash" />
                    <BitGrid hash={image.phash} label="pHash" />
                    <BitGrid hash={image.ahash} label="aHash" />
                  </div>
                </div>

                <div>
                  <p className="text-muted-foreground mb-2 text-sm font-semibold">
                    Firma de color
                  </p>
                  <ColorSignature signature={image.colorSig} />
                </div>

                <div>
                  <p className="text-muted-foreground mb-2 text-sm font-semibold">
                    Valores almacenados
                  </p>
                  <div className="space-y-2">
                    {bitHashes.map(([label, value]) =>
                      value ? (
                        <div
                          key={label}
                          className="border-border flex items-start gap-1 border-b pb-2"
                        >
                          <span className="text-muted-foreground w-12 shrink-0 font-mono text-xs">
                            {label}
                          </span>
                          <code className="min-w-0 flex-1 font-mono text-xs break-all">
                            {value}
                          </code>
                          <CopyButton
                            value={value}
                            label={`Copiar ${label}`}
                            className="-my-1"
                          />
                        </div>
                      ) : null
                    )}
                    {image.colorSig ? (
                      <div className="border-border flex items-start gap-1 border-b pb-2">
                        <span className="text-muted-foreground w-12 shrink-0 font-mono text-xs">
                          Color
                        </span>
                        <code className="min-w-0 flex-1 font-mono text-xs break-all">
                          {image.colorSig}
                        </code>
                        <CopyButton
                          value={image.colorSig}
                          label="Copiar firma de color"
                          className="-my-1"
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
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
