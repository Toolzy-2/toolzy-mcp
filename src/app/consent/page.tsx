import type { Metadata } from "next";
import { headers } from "next/headers";
import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { AuthCard, authStyles as styles } from "@/components/auth/AuthCard";
import { getAuth } from "@/lib/auth/auth";
import { CONSENT_COPY, consentLanguage, type ConsentCopy } from "@/lib/auth/consentCopy";
import { describeApp, describeRedirect, readConsentRequest } from "@/lib/auth/consentRequest";
import { getAuthEnv } from "@/lib/auth/env";
import { ConsentForm } from "./ConsentForm";

// Demande d'autorisation propre à chaque visite : jamais pré-générée au build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const language = consentLanguage((await headers()).get("accept-language"));
  return { title: CONSENT_COPY[language].pageTitle, robots: { index: false, follow: false } };
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Reconstruit la chaîne de requête telle que reçue, paramètres répétés compris. */
function toQueryString(params: Record<string, string | string[] | undefined>): string {
  const entries = Object.entries(params).flatMap(([key, value]) =>
    (Array.isArray(value) ? value : value === undefined ? [] : [value]).map((v) => [key, v]),
  );
  return new URLSearchParams(entries).toString();
}

function Invalid({ copy }: { copy: ConsentCopy }) {
  return (
    <AuthCard>
      <h1 className={styles.title}>{copy.expiredTitle}</h1>
      <p className={styles.subtitle}>{copy.expiredText}</p>
    </AuthCard>
  );
}

/**
 * Écran de consentement de l'AS. Tout ce qui est affiché vient d'une demande
 * dont la signature a été vérifiée ici, côté serveur, et d'une session valide.
 */
export default async function ConsentPage({ searchParams }: { searchParams: SearchParams }) {
  const query = toQueryString(await searchParams);
  const requestHeaders = await headers();
  const language = consentLanguage(requestHeaders.get("accept-language"));
  const copy = CONSENT_COPY[language];
  const { BETTER_AUTH_SECRET } = getAuthEnv();
  const request = await readConsentRequest(query, (query) =>
    verifyOAuthQueryParams(query, BETTER_AUTH_SECRET),
  );
  if (!request.ok) return <Invalid copy={copy} />;

  const auth = getAuth();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) return <Invalid copy={copy} />;

  const client = await auth.api
    .getOAuthClientPublic({ query: { client_id: request.clientId }, headers: requestHeaders })
    .catch((error: unknown) => {
      console.error("[consent] client OAuth introuvable", error);
      return null;
    });
  if (!client) return <Invalid copy={copy} />;

  const appName = describeApp(request.clientId, client.client_name, language);

  return (
    <AuthCard>
      <h1 className={styles.title}>{copy.title}</h1>
      <p className={styles.app}>
        <strong>{appName}</strong> {copy.wants(session.user.name)}
      </p>
      <ul className={styles.scopes}>
        {request.scopes.map((scope) => (
          <li key={scope}>{copy.scopes[scope]}</li>
        ))}
      </ul>
      <p className={styles.note}>{describeRedirect(request.redirectHost, appName, language)}</p>
      <ConsentForm allow={copy.allow} deny={copy.deny} answerError={copy.answerError} />
    </AuthCard>
  );
}
