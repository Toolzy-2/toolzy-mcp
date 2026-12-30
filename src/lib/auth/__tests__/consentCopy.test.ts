import { describe, expect, it } from "vitest";
import { CONSENT_COPY, consentLanguage } from "../consentCopy";
import { describeApp, describeRedirect } from "../consentRequest";
import { TOOLZY_SCOPES } from "../env";

describe("consentLanguage", () => {
  it("passe en anglais quand le navigateur n'accepte pas le français", () => {
    expect(consentLanguage("en-US,en;q=0.9")).toBe("en");
    expect(consentLanguage("nl-BE,nl;q=0.8,en;q=0.5")).toBe("en");
  });

  it("garde le français dès qu'il est accepté, même en second", () => {
    expect(consentLanguage("fr-FR,fr;q=0.9,en;q=0.8")).toBe("fr");
    expect(consentLanguage("en-GB, fr;q=0.3")).toBe("fr");
    expect(consentLanguage("FR")).toBe("fr");
  });

  it("ignore une langue explicitement refusée", () => {
    expect(consentLanguage("en, fr;q=0")).toBe("en");
  });

  it("reste en français quand le navigateur ne dit rien d'exploitable", () => {
    for (const header of [null, undefined, "", "*", " , "]) expect(consentLanguage(header)).toBe("fr");
  });
});

describe("textes des écrans d'autorisation", () => {
  it("chaque langue décrit tous les scopes Toolzy", () => {
    for (const copy of Object.values(CONSENT_COPY)) {
      expect(Object.keys(copy.scopes).sort()).toEqual([...TOOLZY_SCOPES].sort());
    }
  });

  it("garde les libellés anglais cités dans les consignes de connexion", () => {
    expect(CONSENT_COPY.en.title).toBe("Authorize access");
    expect(CONSENT_COPY.en.allow).toBe("Allow");
    expect(CONSENT_COPY.en.deny).toBe("Deny");
  });

  it("ne contient aucun tiret cadratin", () => {
    for (const copy of Object.values(CONSENT_COPY)) {
      const text = [copy.pageTitle, copy.title, copy.wants("a"), copy.redirectLocal("a"), copy.redirectOnline("a"), copy.allow, copy.deny, copy.answerError, copy.expiredTitle, copy.expiredText, ...Object.values(copy.scopes)].join(" ");
      expect(text).not.toMatch(/[—–]/);
    }
  });

  it("décrit l'application et le retour en anglais", () => {
    expect(describeApp("abc123", " ", "en")).toBe("An app");
    expect(describeRedirect("localhost", "Claude Code", "en")).toBe("You will then be sent back to Claude Code on this computer.");
    expect(describeRedirect("chatgpt.com", "ChatGPT", "en")).toBe("You will then be sent back to chatgpt.com.");
  });
});
