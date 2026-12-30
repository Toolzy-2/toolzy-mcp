import { z } from "zod";
import { readOnlyTool } from "./toolAnnotations";
import { securityMeta } from "./auth/protectedTools";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { searchTools } from "../tools/search-tools";
import { getToolDetails } from "../tools/get-tool-details";
import { checkAvailability } from "../tools/check-availability";
import type { DbSource } from "./guard/types";
import { withPublicCallLog } from "./logging/publicCallLog";

/**
 * Enregistre les 3 tools read-only de Toolzy sur une instance McpServer.
 *
 * Source de vérité unique, partagée par les deux transports :
 *  - HTTP (Streamable HTTP) via src/app/api/[transport]/route.ts (déploiement Vercel)
 *  - stdio via src/server.ts (usage local / npx)
 */
export function registerToolzyTools(server: McpServer, options: { readonly logSource?: DbSource } = {}): void {
  // Journal des appels (table mcp_logs, lue par l'admin) : seulement sur le transport HTTP.
  const logged = <A extends object, R extends { content?: ReadonlyArray<{ type: string; text?: string }>; isError?: boolean }>(
    tool: string,
    handler: (args: A) => Promise<R>,
  ) => (options.logSource ? withPublicCallLog(tool, options.logSource, handler) : handler);

  server.registerTool(
    "search_tools",
    {
      _meta: securityMeta("search_tools"),
      title: "Rechercher des outils",
      annotations: readOnlyTool("Rechercher des outils"),
      description:
        "Recherche d'outils et équipements disponibles à la location sur Toolzy. Utilisez ce tool quand l'utilisateur cherche un outil, veut louer du matériel, ou demande ce qui est disponible près de chez lui (ex: 'perceuse à Bordeaux', 'tondeuse à gazon', 'outils de bricolage'). " +
        "La recherche couvre la commune demandée PUIS les communes voisines dans un rayon de 15 km : chaque résultat porte `is_local` et `distance_km`, et `search_area` donne la répartition. " +
        "Indiquez toujours à l'utilisateur ce qui est dans sa ville et ce qui est à côté, avec la distance.",
      inputSchema: {
        query: z.string().optional().describe("Recherche textuelle (nom d'outil, marque, type)"),
        city: z
          .string()
          .optional()
          .describe("Ville de recherche. Les communes voisines sont incluses automatiquement."),
        zipcode: z.string().optional().describe("Code postal (filtre par préfixe)"),
        category: z.string().optional().describe("Catégorie d'outils"),
        price_max: z.number().optional().describe("Prix maximum par jour en euros"),
        delivery: z.boolean().optional().describe("Filtrer sur livraison disponible"),
        coaching: z.boolean().optional().describe("Filtrer sur accompagnement disponible"),
        radius_km: z
          .number()
          .min(1)
          .max(100)
          .optional()
          .describe(
            "Rayon autour de la ville en km (défaut: 15). N'élargissez que si l'utilisateur accepte de se déplacer plus loin.",
          ),
        country: z
          .enum(["france", "belgique"])
          .optional()
          .describe("Marché à interroger, pour lever une ambiguïté de commune homonyme (ex: Bruges)."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(20)
          .optional()
          .describe("Nombre max de résultats (défaut: 10, max: 20)"),
      },
    },
    logged("search_tools", searchTools),
  );

  server.registerTool(
    "get_tool_details",
    {
      _meta: securityMeta("get_tool_details"),
      title: "Détails d'un outil",
      annotations: readOnlyTool("Détails d'un outil"),
      description:
        "Récupère les informations détaillées d'un outil sur Toolzy : prix, caractéristiques, photos. Utilisez ce tool quand l'utilisateur veut en savoir plus sur un outil spécifique après avoir vu les résultats de recherche. " +
        "Renvoie aussi `similar_tools` : des alternatives de la même catégorie dans un rayon de 20 km avec leur distance — à proposer si l'outil est jugé trop cher ou trop loin.",
      inputSchema: {
        tool_url: z
          .string()
          .describe("URL de l'annonce Toolzy (ex: https://www.toolzy.io/listings/perceuse-makita)"),
      },
    },
    logged("get_tool_details", getToolDetails),
  );

  server.registerTool(
    "check_availability",
    {
      _meta: securityMeta("check_availability"),
      title: "Vérifier la disponibilité",
      annotations: readOnlyTool("Vérifier la disponibilité"),
      description:
        "Vérifie si un outil est disponible pour des dates données et calcule le prix total. Utilisez ce tool quand l'utilisateur demande la disponibilité, veut savoir le prix pour une période, ou demande 'est-ce disponible ce weekend ?'.",
      inputSchema: {
        tool_url: z
          .string()
          .describe("URL de l'annonce Toolzy (ex: https://www.toolzy.io/listings/perceuse-makita)"),
        start_date: z.string().describe("Date de début (YYYY-MM-DD)"),
        end_date: z.string().describe("Date de fin (YYYY-MM-DD)"),
      },
    },
    logged("check_availability", checkAvailability),
  );
}

