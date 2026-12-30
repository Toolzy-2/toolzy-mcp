import type { TOOLZY_SCOPES } from "./env";

type ToolzyScope = (typeof TOOLZY_SCOPES)[number];

export type ConsentLanguage = "fr" | "en";

/**
 * Langue des écrans d'autorisation : le français dès qu'il figure parmi les
 * langues acceptées par le navigateur (ou si le navigateur ne dit rien),
 * l'anglais sinon. Ces écrans sont ouverts depuis des assistants par des
 * personnes qui ne lisent pas toutes le français.
 */
export function consentLanguage(acceptLanguage: string | null | undefined): ConsentLanguage {
  const tags = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const quality = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { tag: tag.trim().toLowerCase(), refused: quality !== undefined && Number(quality.slice(2)) === 0 };
    })
    .filter(({ tag, refused }) => tag !== "" && tag !== "*" && !refused);
  if (tags.length === 0) return "fr";
  return tags.some(({ tag }) => tag.split("-")[0] === "fr") ? "fr" : "en";
}

export interface ConsentCopy {
  pageTitle: string;
  title: string;
  /** Phrase d'introduction ; l'application et le compte sont insérés par l'écran. */
  wants: (account: string) => string;
  scopes: Readonly<Record<ToolzyScope, string>>;
  redirectLocal: (appName: string) => string;
  redirectOnline: (host: string) => string;
  allow: string;
  deny: string;
  answerError: string;
  expiredTitle: string;
  expiredText: string;
  genericApp: string;
}

/**
 * Les libellés anglais des boutons sont cités dans les consignes de connexion
 * remises aux équipes qui vérifient le connecteur.
 */
export const CONSENT_COPY: Readonly<Record<ConsentLanguage, ConsentCopy>> = Object.freeze({
  fr: {
    pageTitle: "Autoriser une application | Toolzy",
    title: "Autoriser l'accès",
    wants: (account) => `souhaite accéder à votre compte Toolzy (${account}) pour :`,
    scopes: {
      "profile:read": "Voir votre profil",
      "reservations:read": "Voir vos réservations",
      "reservations:write": "Gérer vos réservations",
      "messages:read": "Lire vos messages",
      "messages:write": "Envoyer des messages en votre nom",
      "listings:read": "Voir vos annonces",
      "listings:write": "Modifier vos annonces",
    },
    redirectLocal: (appName) => `Vous serez ensuite renvoyé vers ${appName} sur cet ordinateur.`,
    redirectOnline: (host) => `Vous serez ensuite renvoyé vers ${host}.`,
    allow: "Autoriser",
    deny: "Refuser",
    answerError: "Réponse impossible pour le moment. Réessayez.",
    expiredTitle: "Demande expirée",
    expiredText: "Ce lien d'autorisation n'est plus valable. Relancez la connexion depuis votre assistant.",
    genericApp: "Une application",
  },
  en: {
    pageTitle: "Authorize an app | Toolzy",
    title: "Authorize access",
    wants: (account) => `wants to access your Toolzy account (${account}) to:`,
    scopes: {
      "profile:read": "View your profile",
      "reservations:read": "View your reservations",
      "reservations:write": "Manage your reservations",
      "messages:read": "Read your messages",
      "messages:write": "Send messages on your behalf",
      "listings:read": "View your listings",
      "listings:write": "Edit your listings",
    },
    redirectLocal: (appName) => `You will then be sent back to ${appName} on this computer.`,
    redirectOnline: (host) => `You will then be sent back to ${host}.`,
    allow: "Allow",
    deny: "Deny",
    answerError: "Your answer could not be sent. Try again.",
    expiredTitle: "Request expired",
    expiredText: "This authorization link is no longer valid. Restart the connection from your assistant.",
    genericApp: "An app",
  },
});
