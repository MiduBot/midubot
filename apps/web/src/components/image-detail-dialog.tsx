import {
  Dialog,
  DialogBody,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@midubot/ui/components/dialog";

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
      open={image !== null}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      {image ? (
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <div className="min-w-0">
              <DialogTitle
                translate="no"
                className="line-clamp-2 break-all"
                title={image.name}
              >
                {image.name}
              </DialogTitle>
              <DialogDescription>
                Imagen #{image.id} ·{" "}
                {formatDimensions(image.width, image.height)} ·{" "}
                {formatDateTime(image.createdAt)}
              </DialogDescription>
            </div>
            <DialogCloseButton />
          </DialogHeader>

          <DialogBody>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="min-w-0 space-y-3">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl">
                  <ImagePreview
                    url={image.url}
                    colorSig={image.colorSig}
                    fit="contain"
                  />
                </div>
                <div>
                  <p className="detail-label">URL original</p>
                  <div className="mt-2 flex items-start gap-1">
                    <code className="bg-ink rounded-control text-micro text-ink-muted min-w-0 flex-1 p-3 font-mono break-all">
                      {image.url}
                    </code>
                    <CopyButton value={image.url} label="Copiar URL original" />
                  </div>
                  <a
                    href={image.url}
                    target="_blank"
                    rel="noreferrer"
                    className="more-link mt-2"
                  >
                    Abrir URL original
                  </a>
                </div>
              </div>

              <div className="min-w-0 space-y-5">
                <div>
                  <p className="detail-label">Huellas perceptuales</p>
                  <div className="mt-2 grid grid-cols-3 gap-3">
                    <BitGrid hash={image.hash} label="dHash" />
                    <BitGrid hash={image.phash} label="pHash" />
                    <BitGrid hash={image.ahash} label="aHash" />
                  </div>
                </div>

                <div>
                  <p className="detail-label mb-2">Firma de color</p>
                  <ColorSignature signature={image.colorSig} />
                </div>

                <div>
                  <p className="detail-label mb-2">Valores almacenados</p>
                  <div className="space-y-2">
                    {bitHashes.map(([label, value]) =>
                      value ? (
                        <div
                          key={label}
                          className="border-border flex items-start gap-1 border-b pb-2"
                        >
                          <span className="text-micro text-muted-foreground w-12 shrink-0 font-mono">
                            {label}
                          </span>
                          <code className="text-micro text-foreground min-w-0 flex-1 font-mono break-all">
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
                        <span className="text-micro text-muted-foreground w-12 shrink-0 font-mono">
                          Color
                        </span>
                        <code className="text-micro text-foreground min-w-0 flex-1 font-mono break-all">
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
          </DialogBody>
        </DialogContent>
      ) : null}
    </Dialog>
  );
};
