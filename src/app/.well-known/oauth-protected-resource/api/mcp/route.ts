import { getAuth } from "@/lib/auth/auth";
import { advertiseOfflineAccess } from "@/lib/auth/offlineAccess";

export const runtime = "nodejs";
// Dépend de la configuration et de la base : jamais évaluée au build.
export const dynamic = "force-dynamic";

// RFC 9728 : le plugin mcp() sert ce document dès que la requête atteint le handler.
// Il n'y annonce pas `offline_access` : on l'ajoute pour les clients qui ne lisent que ce document.
export const GET = async (request: Request) => advertiseOfflineAccess(await getAuth().handler(request));
