/**
 * `offline_access` est le scope qui donne droit à un jeton de renouvellement.
 *
 * Le plugin mcp() ne l'annonce que dans les métadonnées du serveur
 * d'autorisation. Or certains clients (ChatGPT) ne demandent que les scopes
 * lus dans les métadonnées de la ressource ou dans le défi `WWW-Authenticate` :
 * sans lui, ils n'obtiennent aucun jeton de renouvellement et la connexion
 * tombe à l'expiration du jeton d'accès.
 */
export const OFFLINE_ACCESS_SCOPE = "offline_access";

const withOfflineAccess = (scopes: readonly string[]): string[] =>
  scopes.includes(OFFLINE_ACCESS_SCOPE) ? [...scopes] : [...scopes, OFFLINE_ACCESS_SCOPE];

/** Valeur `scope` d'un défi `WWW-Authenticate` pour les scopes d'un outil. */
export const challengeScope = (scopes: readonly string[]): string => withOfflineAccess(scopes).join(" ");

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/**
 * Ajoute `offline_access` à `scopes_supported` du document RFC 9728 servi par
 * le plugin mcp(). Toute réponse inattendue (erreur, autre format, document
 * sans scopes) est rendue telle quelle.
 */
export async function advertiseOfflineAccess(response: Response): Promise<Response> {
  if (!response.ok) return response;
  if (!response.headers.get("content-type")?.includes("application/json")) return response;

  const metadata: unknown = await response
    .clone()
    .json()
    .catch(() => null);
  if (typeof metadata !== "object" || metadata === null) return response;

  const { scopes_supported: scopes } = metadata as { scopes_supported?: unknown };
  if (!isStringArray(scopes)) return response;

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(JSON.stringify({ ...metadata, scopes_supported: withOfflineAccess(scopes) }), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
