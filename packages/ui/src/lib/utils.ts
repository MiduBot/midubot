import { createCn } from "cn/config";

export const cn = createCn({
  extend: {
    theme: {
      text: ["micro", "meta", "body", "lead", "heading", "title", "metric"],
      ease: ["snappy"],
      radius: ["control", "panel"],
    },
  },
});
