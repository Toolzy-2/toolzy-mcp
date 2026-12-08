import { describe, it, expect } from "vitest";
import { advertiseOfflineAccess, challengeScope, OFFLINE_ACCESS_SCOPE } from "../offlineAccess";

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), {
    status: 200,
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
  });

describe("scope annoncé dans le défi WWW-Authenticate", () => {
  it("ajoute offline_access aux scopes de l'outil", () => {
    expect(challengeScope(["messages:read"])).toBe("messages:read offline_access");
  });

  it("ne le répète pas s'il est déjà demandé", () => {
    expect(challengeScope(["profile:read", OFFLINE_ACCESS_SCOPE])).toBe("profile:read offline_access");
  });

  it("ne modifie pas la liste reçue", () => {
    const scopes = Object.freeze(["listings:write"]);
    challengeScope(scopes);
    expect(scopes).toEqual(["listings:write"]);
  });
});

describe("métadonnées de la ressource protégée (RFC 9728)", () => {
  it("ajoute offline_access à scopes_supported", async () => {
    const response = await advertiseOfflineAccess(
      json({ resource: "https://mcp.toolzy.io/api/mcp", scopes_supported: ["profile:read", "messages:read"] }),
    );
    expect(await response.json()).toEqual({
      resource: "https://mcp.toolzy.io/api/mcp",
      scopes_supported: ["profile:read", "messages:read", "offline_access"],
    });
  });

  it("garde le statut et les en-têtes de la réponse d'origine", async () => {
    const response = await advertiseOfflineAccess(
      json({ scopes_supported: ["profile:read"] }, { headers: { "Cache-Control": "public, max-age=60" } }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=60");
    expect(response.headers.get("Content-Type")).toContain("application/json");
  });

  it("ne duplique pas offline_access", async () => {
    const response = await advertiseOfflineAccess(json({ scopes_supported: ["profile:read", "offline_access"] }));
    expect((await response.json()).scopes_supported).toEqual(["profile:read", "offline_access"]);
  });

  it("laisse intacte une réponse en erreur", async () => {
    const response = await advertiseOfflineAccess(json({ error: "not_found" }, { status: 404 }));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "not_found" });
  });

  it("laisse intact un document sans scopes_supported", async () => {
    const response = await advertiseOfflineAccess(json({ resource: "https://mcp.toolzy.io/api/mcp" }));
    expect(await response.json()).toEqual({ resource: "https://mcp.toolzy.io/api/mcp" });
  });

  it("laisse intacte une réponse qui n'est pas du JSON", async () => {
    const response = await advertiseOfflineAccess(new Response("<html></html>", { status: 200 }));
    expect(await response.text()).toBe("<html></html>");
  });
});
