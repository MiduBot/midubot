import { expect, test, mock } from "bun:test";
import { Collection, type ButtonInteraction } from "discord.js";
import { es } from "@/i18n/es";
import { imageControls } from "@/features/images/services/image-controls";

const sweep = mock(() => {});
mock.module("@/features/images/services/image-match.service", () => ({ queueSavedImageSweep: sweep }));
const add = mock(async () => {});
class Duplicate extends Error {}
mock.module("@/features/language", () => ({ LanguageService: { getLanguage: async () => "es" } }));
mock.module("@/features/images/services/image.service", () => ({
  ImageService: { addImage: add },
  DuplicateImageError: Duplicate,
}));
import { saveAlertImage } from "@/features/images/handlers/save-alert-image";

test("each numbered button saves only its own attachment and leaves the rest available", async () => {
  const { rows, files } = imageControls(
    Array.from({ length: 10 }, () => ({
      name: "same.png",
      attachment: Buffer.from("data"),
    })),
    es.monitor,
    "1234",
  );
  expect(rows.map((row) => row.components.length)).toEqual([5, 5]);
  const edit = mock(async (_payload: any) => {});
  const message = {
    author: { id: "bot" },
    components: rows,
    edit,
    attachments: new Collection(
      files.map(
        (file, i) =>
          [
            String(i),
            {
              name: file.name,
              id: String(i),
              contentType: "image/png",
              url: "https://cdn.test/" + i,
            },
          ] as const,
      ),
    ),
    async fetch() {
      return this;
    },
  };
  let permitted = false;
  const interaction = {
    guild: { id: "guild" },
    client: { user: { id: "bot" } },
    message,
    memberPermissions: { has: () => permitted },
    customId: rows[1].components[1].toJSON().custom_id,
    deferReply: async () => {},
    editReply: async () => {},
  } as unknown as ButtonInteraction;
  await saveAlertImage(interaction);
  expect(add).not.toHaveBeenCalled();
  permitted = true;
  await saveAlertImage(interaction);
  expect(add).toHaveBeenCalledTimes(1);
  expect(add).toHaveBeenCalledWith("guild", "7-same.png", "https://cdn.test/6");
  expect(sweep).toHaveBeenCalledWith(interaction.guild, "1234", "https://cdn.test/6");
  const buttons = edit.mock.calls[0][0].components[1].components;
  expect(buttons[1].disabled).toBe(true);
  expect(buttons[0].disabled).not.toBe(true);
  add.mockRejectedValueOnce(new Duplicate());
  await saveAlertImage(interaction);
  expect(sweep).toHaveBeenCalledTimes(1);
  expect(edit.mock.calls[1][0].components[1].components[1].label).toContain(
    es.monitor.image_exists,
  );
});
