import type { SimilarImageMatch } from "./image.service";

export function isBlockedImageMatch({ similarity }: SimilarImageMatch): boolean {
  return similarity.isSimilar && similarity.confidence >= 90;
}
