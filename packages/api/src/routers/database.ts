import type { Database } from "@midubot/db";
import {
  aiChatAllowlistTable,
  aiChatConfigTable,
  aiChatFeedbackTable,
  aiModCasesTable,
  aiModIgnoredChannelsTable,
  aiModMaliciousMessagesTable,
  aiModModRolesTable,
  aiModNotifyTargetsTable,
  aiModPromptsTable,
  aiModQuarantineTable,
  aiModRolloutTable,
  aiModSelfpromoBypassChannelsTable,
  botInstanceTable,
  fileExemptionsTable,
  guildConfigsTable,
  imagesTable,
  jobGuardCasesTable,
  jobGuardPromptsTable,
  linkCooldownChannelsTable,
  linkCooldownEntriesTable,
  logChannelsTable,
  modActionsTable,
  modNotesTable,
  moderationActionsTable,
  moderationDigestStateTable,
  moderationFeatureConfigsTable,
  moderationFeedbackTable,
  moderationRunsTable,
  moderationTargetsTable,
  uniqueChannelsTable,
  uniqueMessagesTable,
  whitelistsTable,
} from "@midubot/db/schema";
import { ORPCError } from "@orpc/server";
import { getTableColumns, getTableName, sql } from "drizzle-orm";
import type { Table } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";

interface ExplorerEntry {
  key: string;
  label: string;
  group: string;
  description: string;
  tableName: string;
  columns: string[];
}

const entry = <T extends Table>(
  key: string,
  label: string,
  group: string,
  description: string,
  table: T
): ExplorerEntry => ({
  key,
  label,
  group,
  description,
  tableName: getTableName(table),
  columns: Object.values(
    getTableColumns(table) as Record<string, { name: string }>
  ).map((column) => column.name),
});

export const DATABASE_TABLES: ExplorerEntry[] = [
  entry(
    "images",
    "Imágenes",
    "Moderación",
    "Imágenes registradas y sus fingerprints perceptuales.",
    imagesTable
  ),
  entry(
    "mod_actions",
    "Acciones",
    "Moderación",
    "Historial de acciones de moderación automáticas y manuales.",
    modActionsTable
  ),
  entry(
    "mod_notes",
    "Notas",
    "Moderación",
    "Notas internas de moderación sobre usuarios.",
    modNotesTable
  ),
  entry(
    "ai_mod_cases",
    "Casos IA",
    "Moderación IA",
    "Casos evaluados por la moderación con IA.",
    aiModCasesTable
  ),
  entry(
    "ai_mod_ai_prompts",
    "Prompts aprendidos",
    "Moderación IA",
    "Notas de aprendizaje generadas a partir de correcciones.",
    aiModPromptsTable
  ),
  entry(
    "ai_mod_quarantine",
    "Cuarentena",
    "Moderación IA",
    "Miembros nuevos y recuento de mensajes analizados.",
    aiModQuarantineTable
  ),
  entry(
    "ai_mod_mod_roles",
    "Roles de moderación",
    "Moderación IA",
    "Roles que activan el análisis al ser mencionados.",
    aiModModRolesTable
  ),
  entry(
    "ai_mod_ignored_channels",
    "Canales ignorados",
    "Moderación IA",
    "Canales y categorías fuera del análisis.",
    aiModIgnoredChannelsTable
  ),
  entry(
    "ai_mod_notify_targets",
    "Destinatarios de alertas",
    "Moderación IA",
    "Usuarios y roles mencionados en alertas.",
    aiModNotifyTargetsTable
  ),
  entry(
    "ai_mod_selfpromo_bypass_channels",
    "Bypass de autopromoción",
    "Moderación IA",
    "Canales donde se permite autopromoción válida.",
    aiModSelfpromoBypassChannelsTable
  ),
  entry(
    "ai_mod_malicious_messages",
    "Mensajes maliciosos",
    "Moderación IA",
    "Ejemplos de mensajes confirmados o descartados.",
    aiModMaliciousMessagesTable
  ),
  entry(
    "ai_mod_rollout",
    "Despliegue IA",
    "Moderación IA",
    "Fecha de inicio del despliegue de cuarentena.",
    aiModRolloutTable
  ),
  entry(
    "job_guard_cases",
    "Casos Job guard",
    "Moderación IA",
    "Casos del filtro de ofertas de trabajo.",
    jobGuardCasesTable
  ),
  entry(
    "job_guard_prompts",
    "Prompts Job guard",
    "Moderación IA",
    "Notas de aprendizaje del filtro de ofertas de trabajo.",
    jobGuardPromptsTable
  ),
  entry(
    "moderation_runs",
    "Ejecuciones",
    "Moderación IA",
    "Ejecuciones de los modelos de moderación.",
    moderationRunsTable
  ),
  entry(
    "moderation_targets",
    "Objetivos",
    "Moderación IA",
    "Mensajes candidatos evaluados en cada ejecución.",
    moderationTargetsTable
  ),
  entry(
    "moderation_feedback",
    "Feedback",
    "Moderación IA",
    "Confirmaciones y correcciones de los moderadores.",
    moderationFeedbackTable
  ),
  entry(
    "moderation_actions",
    "Acciones automáticas",
    "Moderación IA",
    "Acciones de Discord ejecutadas tras una decisión.",
    moderationActionsTable
  ),
  entry(
    "moderation_feature_configs",
    "Modos por servidor",
    "Moderación IA",
    "Modo de operación de cada feature de moderación.",
    moderationFeatureConfigsTable
  ),
  entry(
    "moderation_digest_state",
    "Estado del resumen",
    "Moderación IA",
    "Última vez que se envió el resumen de moderación.",
    moderationDigestStateTable
  ),
  entry(
    "ai_chat_config",
    "Chat IA",
    "Chat IA",
    "Configuración del chatbot por servidor.",
    aiChatConfigTable
  ),
  entry(
    "ai_chat_allowlist",
    "Acceso del chat",
    "Chat IA",
    "Usuarios, roles y excepciones que pueden hablar con el chat.",
    aiChatAllowlistTable
  ),
  entry(
    "ai_chat_feedback",
    "Feedback del chat",
    "Chat IA",
    "Mensajes respondidos, modelos y latencias.",
    aiChatFeedbackTable
  ),
  entry(
    "log_channels",
    "Canales de log",
    "Canales",
    "Canal donde el bot publica alertas de moderación.",
    logChannelsTable
  ),
  entry(
    "unique_channels",
    "Canal único",
    "Canales",
    "Canal donde cada usuario mantiene un solo mensaje.",
    uniqueChannelsTable
  ),
  entry(
    "unique_messages",
    "Mensajes únicos",
    "Canales",
    "Último mensaje registrado por usuario en el canal único.",
    uniqueMessagesTable
  ),
  entry(
    "link_cooldown_channels",
    "Cooldown de enlaces",
    "Canales",
    "Reglas de cooldown de enlaces por canal.",
    linkCooldownChannelsTable
  ),
  entry(
    "link_cooldown_entries",
    "Enlaces registrados",
    "Canales",
    "Enlaces enviados dentro de las ventanas de cooldown.",
    linkCooldownEntriesTable
  ),
  entry(
    "whitelists",
    "Whitelist",
    "Permisos",
    "Roles, usuarios y permisos autorizados.",
    whitelistsTable
  ),
  entry(
    "file_exemptions",
    "Exenciones de archivos",
    "Permisos",
    "Usuarios exentos del filtro de archivos.",
    fileExemptionsTable
  ),
  entry(
    "guild_configs",
    "Configuración de servidor",
    "Configuración",
    "Idioma y filtros activos de cada servidor.",
    guildConfigsTable
  ),
  entry(
    "bot_instance",
    "Instancia activa",
    "Sistema",
    "Bloqueo de instancia que posee la sesión de Discord.",
    botInstanceTable
  ),
];

const registryMap = new Map(DATABASE_TABLES.map((item) => [item.key, item]));

const countAllTables = async (db: Database): Promise<Map<string, number>> => {
  const unionParts = DATABASE_TABLES.map(
    (item) =>
      sql`SELECT ${item.key} AS k, COUNT(*) AS n FROM ${sql.identifier(item.tableName)}`
  );
  const rows = await db.all<{ k: string; n: number }>(
    sql.join(unionParts, sql` UNION ALL `)
  );
  return new Map(rows.map((row) => [row.k, Number(row.n ?? 0)]));
};

const countRows = async (db: Database, tableName: string): Promise<number> => {
  const rows = await db.all<{ n: number }>(
    sql`SELECT COUNT(*) AS n FROM ${sql.identifier(tableName)}`
  );
  return Number(rows[0]?.n ?? 0);
};

const normalizeCell = (value: unknown): string | number | boolean | null => {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "bigint") {
    return value.toString();
  }
  if (
    typeof value === "number" ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (value instanceof Uint8Array) {
    return `<blob ${value.byteLength} bytes>`;
  }
  if (value instanceof ArrayBuffer) {
    return `<blob ${value.byteLength} bytes>`;
  }
  return JSON.stringify(value);
};

const paginationInput = z.object({
  key: z.string().min(1).max(64),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(50).optional(),
});

export const databaseRouter = {
  tables: protectedProcedure.handler(async ({ context }) => {
    const counts = await countAllTables(context.db);
    return {
      items: DATABASE_TABLES.map((item) => ({
        key: item.key,
        label: item.label,
        group: item.group,
        description: item.description,
        rows: counts.get(item.key) ?? 0,
      })),
    };
  }),

  rows: protectedProcedure
    .input(paginationInput)
    .handler(async ({ context, input }) => {
      const entryInfo = registryMap.get(input.key);
      if (!entryInfo) {
        throw new ORPCError("NOT_FOUND", { message: "Tabla no encontrada" });
      }
      const page = input.page ?? 1;
      const pageSize = input.pageSize ?? 25;
      const offset = (page - 1) * pageSize;
      const { db } = context;
      const [orderColumn] = entryInfo.columns;
      const orderByClause = orderColumn
        ? sql` ORDER BY ${sql.identifier(orderColumn)} DESC`
        : sql``;

      const [total, rows] = await Promise.all([
        countRows(db, entryInfo.tableName),
        db.all<Record<string, unknown>>(
          sql`SELECT * FROM ${sql.identifier(entryInfo.tableName)}${orderByClause} LIMIT ${pageSize} OFFSET ${offset}`
        ),
      ]);

      return {
        key: entryInfo.key,
        label: entryInfo.label,
        group: entryInfo.group,
        description: entryInfo.description,
        columns: entryInfo.columns,
        rows: rows.map((row) => {
          const mapped: Record<string, string | number | boolean | null> = {};
          for (const column of entryInfo.columns) {
            mapped[column] = normalizeCell(row[column]);
          }
          return mapped;
        }),
        total,
        page,
        pageSize,
      };
    }),
};
