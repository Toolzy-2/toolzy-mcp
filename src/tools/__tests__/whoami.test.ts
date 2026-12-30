import { afterEach, describe, expect, it, vi } from "vitest";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";

const session = vi.hoisted(() => ({ openUserSession: vi.fn() }));
vi.mock("../../lib/auth/userSession", () => session);

import { accountTypeOf, whoami } from "../whoami";

const authInfo: AuthInfo = {
  token: "jwt",
  clientId: "https://chatgpt.com/oauth/client.json",
  scopes: ["profile:read", "messages:read"],
  extra: { userId: "ba-user-1" },
};

afterEach(() => vi.clearAllMocks());

describe("whoami", () => {
  it("renvoie l'identité du compte connecté", async () => {
    session.openUserSession.mockResolvedValue({
      userId: "6594d54c-1a16-42c2-9892-c2bc6aff4eb0",
      email: "alice@example.com",
      profile: { prenom: "Alice", role: "Owner", is_super_loueur: true },
    });

    expect(await whoami(authInfo)).toEqual({
      email: "alice@example.com",
      first_name: "Alice",
      account_type: "particulier",
      trusted_owner: true,
    });
  });

  it("ne renvoie aucun identifiant interne ni détail de la connexion", async () => {
    session.openUserSession.mockResolvedValue({
      userId: "6594d54c-1a16-42c2-9892-c2bc6aff4eb0",
      email: null,
      profile: { prenom: null, role: "OwnerPro", is_super_loueur: null },
    });

    const result = await whoami(authInfo);
    const text = JSON.stringify(result);
    for (const leaked of ["6594d54c", "ba-user-1", "chatgpt.com", "profile:read", "jwt"]) expect(text).not.toContain(leaked);
    expect(result).toMatchObject({ account_type: "professionnel", trusted_owner: false });
  });

  it("présente un compte d'administration comme un particulier", () => {
    expect(accountTypeOf("Admin")).toBe("particulier");
    expect(accountTypeOf(null)).toBe("particulier");
  });
});
