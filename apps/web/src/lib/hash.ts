export const hashBits = (hash: string | null | undefined): (0 | 1)[] | null => {
  if (!hash || !/^[01]{64}$/u.test(hash)) {
    return null;
  }
  return Array.from(hash, (bit) => (bit === "1" ? 1 : 0));
};

export const colorSignatureCells = (
  signature: string | null | undefined
): string[] | null => {
  if (!signature || !/^[0-9a-f]{96}$/iu.test(signature)) {
    return null;
  }
  return Array.from(
    { length: 16 },
    (_item, index) => `#${signature.slice(index * 6, index * 6 + 6)}`
  );
};

export const platformLabel = (platform: number | null): string => {
  if (platform === null) {
    return "—";
  }
  if (platform === 1) {
    return "YouTube";
  }
  if (platform === 2) {
    return "LinkedIn";
  }
  if (platform === 3) {
    return "X / Instagram";
  }
  if (platform === 4) {
    return "Otra plataforma";
  }
  return "No aplica";
};
