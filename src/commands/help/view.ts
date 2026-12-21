import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import {
  CATEGORY_ORDER,
  getCatalog,
  getCategory,
  getSubcommand,
  type CategoryHelp,
  type HelpCategoryId,
  type SubcommandHelp,
} from "./catalog";
import { getTranslation, type Language, type Translations } from "@/i18n";
import { botVersion } from "@/features/system";

export type HelpView =
  | { kind: "home" }
  | { kind: "cat"; id: HelpCategoryId }
  | { kind: "sub"; cat: HelpCategoryId; id: string };

export const HELP_CUSTOM_IDS = {
  selectPrefix: "help_select",
  homePrefix: "help_home",
  backPrefix: "help_back",
  closePrefix: "help_close",
} as const;

export function selectCustomId(userId: string): string {
  return `${HELP_CUSTOM_IDS.selectPrefix}:${userId}`;
}

export function homeCustomId(userId: string): string {
  return `${HELP_CUSTOM_IDS.homePrefix}:${userId}`;
}

export function backCustomId(target: string, userId: string): string {
  return `${HELP_CUSTOM_IDS.backPrefix}:${target}:${userId}`;
}

export function closeCustomId(userId: string): string {
  return `${HELP_CUSTOM_IDS.closePrefix}:${userId}`;
}

export function parseHelpCustomId(
  customId: string,
):
  | { kind: "select"; userId: string | null }
  | { kind: "home"; userId: string | null }
  | { kind: "back"; target: string; userId: string | null }
  | { kind: "close"; userId: string | null }
  | { kind: "other" } {
  for (const prefix of [
    HELP_CUSTOM_IDS.selectPrefix,
    HELP_CUSTOM_IDS.homePrefix,
    HELP_CUSTOM_IDS.closePrefix,
  ]) {
    if (customId === prefix) {
      return { kind: prefix.slice(5) as "select" | "home" | "close", userId: null };
    }
  }
  const parts = customId.split(":");
  const [head, ...rest] = parts;
  if (head === HELP_CUSTOM_IDS.selectPrefix) {
    return { kind: "select", userId: rest.join(":") || null };
  }
  if (head === HELP_CUSTOM_IDS.homePrefix) {
    return { kind: "home", userId: rest.join(":") || null };
  }
  if (head === HELP_CUSTOM_IDS.closePrefix) {
    return { kind: "close", userId: rest.join(":") || null };
  }
  if (head === HELP_CUSTOM_IDS.backPrefix) {
    const userId = rest.length > 0 ? rest[rest.length - 1] : null;
    const target = rest.length > 1 ? rest.slice(0, -1).join(":") : "home";
    return { kind: "back", target, userId };
  }
  return { kind: "other" };
}

function viewToSelectValue(view: HelpView): string {
  if (view.kind === "home") return "home";
  if (view.kind === "cat") return `cat:${view.id}`;
  return `sub:${view.cat}:${view.id}`;
}

function parseSelectValue(
  value: string,
): HelpView | null {
  // Keep navigation working in help messages sent before the categories moved.
  if (value === "cat:autonomous") return { kind: "cat", id: "aimod" };
  value = value.replace(/^sub:autonomous:/, "sub:aimod:")
    .replace(/^sub:moderation:(?=(?:fileexempt|allowfile)(?:-remove)?$)/, "sub:files:");
  if (value === "home") return { kind: "home" };
  if (value.startsWith("cat:")) {
    const id = value.slice(4);
    if (!isHelpCategoryId(id)) return null;
    return { kind: "cat", id };
  }
  if (value.startsWith("sub:")) {
    const rest = value.slice(4);
    const idx = rest.indexOf(":");
    if (idx < 0) return null;
    const catId = rest.slice(0, idx);
    if (!isHelpCategoryId(catId)) return null;
    return {
      kind: "sub",
      cat: catId,
      id: rest.slice(idx + 1),
    };
  }
  return null;
}

function replacePrefix(text: string, prefix: string): string {
  return text.replace(/\{prefix\}/g, prefix);
}

function backTargetOf(view: HelpView): string {
  if (view.kind === "home") return "home";
  if (view.kind === "cat") return "home";
  return `cat:${view.cat}`;
}

function renderFooter(
  t: Translations,
  prefix: string,
  userId: string,
  extra?: string,
): string {
  const base = replacePrefix(t.help.footer_text, prefix).replace("{user}", `<@${userId}>`);
  return `-# ${base}${extra ? ` • ${extra}` : ""} • <t:${Math.floor(Date.now() / 1000)}:t>`;
}

function commandDisplay(sub: SubcommandHelp, prefix: string): string {
  if (sub.usage.startsWith("{prefix}")) {
    return `\`${prefix}${sub.name}\``;
  }
  return `*${sub.name}*`;
}

function buildPanel(color: number, header: string, sections: string[], footer: string): ContainerBuilder {
  const panel = new ContainerBuilder().setAccentColor(color)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(header));
  for (const section of sections) {
    panel.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    ).addTextDisplayComponents(new TextDisplayBuilder().setContent(section));
  }
  return panel.addTextDisplayComponents(new TextDisplayBuilder().setContent(footer));
}

function buildHome(t: Translations, prefix: string, userId: string, lang: Language) {
  const catalog = getCatalog(lang);
  const total = catalog.reduce((acc, c) => acc + c.subcommands.length, 0);
  const sections = catalog.map((cat) => [
    `### ${cat.emoji} ${cat.name}`,
    ...cat.subcommands.map((sub) => `• ${commandDisplay(sub, prefix)} — ${sub.summary}`),
  ].join("\n"));
  return buildPanel(
    0x2b2d31,
    `## ${t.help.title.replace("{version}", botVersion)}\n${t.help.home_intro}`,
    sections,
    renderFooter(t, prefix, userId, `${catalog.length} ${t.help.stats_categories} • ${total} ${t.help.stats_commands}`),
  );
}

function buildCategory(t: Translations, prefix: string, userId: string, cat: CategoryHelp) {
  const sections = cat.subcommands.map((sub) =>
    `### ${sub.emoji} ${commandDisplay(sub, prefix)}\n${sub.summary}`);
  if (sections.length) sections.push(`**${t.help.cat_hint}**\n${t.help.cat_hint_value}`);
  return buildPanel(
    cat.color,
    `## ${cat.emoji} ${cat.name}\n${replacePrefix(cat.longDescription, prefix)}`,
    sections,
    renderFooter(t, prefix, userId, `${cat.subcommands.length} ${t.help.commands_count}`),
  );
}

function buildSubcommand(
  t: Translations,
  prefix: string,
  userId: string,
  cat: CategoryHelp,
  sub: SubcommandHelp,
) {
  const title = `${cat.emoji} ${cat.name} › ${sub.emoji} ${sub.name}`;
  const code = (value: string) => `\`\`\`\n${replacePrefix(value, prefix)}\n\`\`\``;
  const inline = (value: string) => `\`${replacePrefix(value, prefix)}\``;
  const sections = [`### 📋 ${t.help.field_usage}\n${code(sub.usage)}`];
  if (sub.aliases?.length) sections.push(`### 🔗 ${t.help.field_aliases}\n${sub.aliases.map(inline).join("  ")}`);
  if (sub.examples.length) sections.push(`### 📂 ${t.help.field_examples}\n${sub.examples.map(code).join("\n")}`);
  sections.push(`### 🔐 ${t.help.field_permissions}\n${sub.permissions}`);
  if (sub.notes) sections.push(`### 💡 ${t.help.field_notes}\n${sub.notes}`);
  if (sub.related?.length) sections.push(`### 📎 ${t.help.field_related}\n${sub.related.map(inline).join("  ")}`);
  return buildPanel(
    cat.color,
    `## ${title}\n${replacePrefix(sub.detail, prefix)}`,
    sections,
    renderFooter(t, prefix, userId, title),
  );
}

function buildCategorySelect(
  t: Translations,
  userId: string,
  lang: "es" | "en",
  current: HelpView,
): StringSelectMenuBuilder {
  const catalog = getCatalog(lang);
  const menu = new StringSelectMenuBuilder()
    .setCustomId(selectCustomId(userId))
    .setPlaceholder(t.help.menu_placeholder)
    .setMinValues(1)
    .setMaxValues(1);

  const currentValue = viewToSelectValue(current);

  menu.addOptions(
    catalog.map((c) =>
      new StringSelectMenuOptionBuilder()
        .setLabel(c.name)
        .setValue(`cat:${c.id}`)
        .setDescription(c.shortDescription.slice(0, 100))
        .setEmoji(c.emoji)
        .setDefault(currentValue === `cat:${c.id}`),
    ),
  );

  return menu;
}

function buildSubcommandSelect(
  t: Translations,
  userId: string,
  cat: CategoryHelp,
  current: HelpView,
): StringSelectMenuBuilder {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(selectCustomId(userId))
    .setPlaceholder(`${t.help.menu_sub_placeholder_prefix} ${cat.emoji} ${cat.name}`)
    .setMinValues(1)
    .setMaxValues(1);

  const currentValue = viewToSelectValue(current);

  menu.addOptions(
    cat.subcommands.map((s) =>
      new StringSelectMenuOptionBuilder()
        .setLabel(s.name)
        .setValue(`sub:${cat.id}:${s.id}`)
        .setDescription(s.summary.slice(0, 100))
        .setEmoji(s.emoji)
        .setDefault(currentValue === `sub:${cat.id}:${s.id}`),
    ),
  );

  return menu;
}

function buildButtonRow(
  t: Translations,
  userId: string,
  view: HelpView,
): ActionRowBuilder<ButtonBuilder> {
  const homeBtn = new ButtonBuilder()
    .setCustomId(homeCustomId(userId))
    .setLabel(t.help.btn_home)
    .setStyle(ButtonStyle.Secondary)
    .setEmoji("🏠");

  const backBtn = new ButtonBuilder()
    .setCustomId(backCustomId(backTargetOf(view), userId))
    .setLabel(t.help.btn_back)
    .setStyle(ButtonStyle.Secondary)
    .setEmoji("↩️");

  const closeBtn = new ButtonBuilder()
    .setCustomId(closeCustomId(userId))
    .setLabel(t.help.btn_close)
    .setStyle(ButtonStyle.Danger)
    .setEmoji("✖️");

  if (view.kind === "home") {
    homeBtn.setDisabled(true);
    backBtn.setDisabled(true);
  } else if (view.kind === "cat") {
    backBtn.setDisabled(false);
  } else {
    backBtn.setDisabled(false);
  }

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    homeBtn,
    backBtn,
    closeBtn,
  );
}

export interface HelpViewResult {
  flags: MessageFlags.IsComponentsV2;
  allowedMentions: { parse: []; repliedUser: false };
  components: [
    ContainerBuilder,
    ActionRowBuilder<StringSelectMenuBuilder>,
    ActionRowBuilder<ButtonBuilder>,
  ];
}

export function buildHelpView(
  view: HelpView,
  lang: Language,
  prefix: string,
  userId: string,
): HelpViewResult {
  const t = getTranslation(lang);
  let panel: ContainerBuilder;
  let select: StringSelectMenuBuilder;
  if (view.kind === "home") {
    panel = buildHome(t, prefix, userId, lang);
    select = buildCategorySelect(t, userId, lang, view);
  } else {
    const cat = getCategory(lang, view.kind === "cat" ? view.id : view.cat);
    if (!cat) return buildHelpView({ kind: "home" }, lang, prefix, userId);
    if (view.kind === "sub") {
      const sub = getSubcommand(lang, view.cat, view.id);
      if (!sub) return buildHelpView({ kind: "cat", id: view.cat }, lang, prefix, userId);
      panel = buildSubcommand(t, prefix, userId, cat, sub);
    } else {
      panel = buildCategory(t, prefix, userId, cat);
    }
    select = buildSubcommandSelect(t, userId, cat, view);
  }
  return {
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [], repliedUser: false },
    components: [
      panel,
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select),
      buildButtonRow(t, userId, view),
    ],
  };
}

export function resolveViewFromSelect(value: string): HelpView | null {
  return parseSelectValue(value);
}

export function resolveViewFromTarget(
  target: string,
): HelpView | null {
  return parseSelectValue(target);
}

export function isHelpCategoryId(value: string): value is HelpCategoryId {
  return CATEGORY_ORDER.includes(value as HelpCategoryId);
}
