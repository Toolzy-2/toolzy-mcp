import { describe, expect, it } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { registerToolzyTools } from "../register";
import { registerAuthenticatedTools } from "../registerAuthenticated";
import { PROTECTED_TOOLS } from "../auth/protectedTools";

/** Liste les outils tels qu'un client MCP les reçoit, en passant par le vrai SDK. */
async function listTools() {
  const server = new McpServer({ name: "toolzy-test", version: "0.0.0" });
  registerToolzyTools(server);
  registerAuthenticatedTools(server);
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0.0.0" });
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  const { tools } = await client.listTools();
  await client.close();
  return tools;
}

describe("tools/list vu par un client", () => {
  it("publie pour chaque outil son mode d'accès", async () => {
    const tools = await listTools();
    expect(tools).toHaveLength(11);
    for (const tool of tools) {
      const scopes = PROTECTED_TOOLS[tool.name];
      expect(tool._meta?.securitySchemes, tool.name).toEqual(
        scopes ? [{ type: "oauth2", scopes: [...scopes] }] : [{ type: "noauth" }],
      );
    }
  });

  it("garde les annotations de lecture et d'écriture", async () => {
    for (const tool of await listTools()) {
      expect(typeof tool.annotations?.readOnlyHint, tool.name).toBe("boolean");
      expect(typeof tool.annotations?.destructiveHint, tool.name).toBe("boolean");
    }
  });

  it("marque comme ouverts sur l'extérieur les outils dont l'effet est visible d'autrui", async () => {
    const open = (await listTools()).filter((tool) => tool.annotations?.openWorldHint).map((tool) => tool.name);
    expect(open.sort()).toEqual(["send_message", "update_my_listing"]);
  });
});
