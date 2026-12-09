/**
 * Vérification du domaine mcp.toolzy.io par Meta pour le connecteur Muse
 * (soumission 6db81fec-af8d-4f18-b304-4f7b30cc374b). Meta attend cette ligne seule,
 * en texte brut, à l'adresse qui porte le jeton. Ce jeton n'est pas un secret :
 * il prouve seulement que nous contrôlons le domaine, et il est lu publiquement par Meta.
 */
const MUSE_CHALLENGE = "muse-challenge=8d973843b8a21d5503ca61a5ae5f99639893af2e9cdc41919e13d64823a3bc08";

export function GET(): Response {
  return new Response(MUSE_CHALLENGE, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
