import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();

vi.mock("../../lib/supabase", () => ({
  getSupabase: () => ({ rpc }),
}));

import { getToolDetails } from "../get-tool-details";

const TOOL_ROW = {
  id: "44444444-4444-4444-4444-444444444444",
  slug: "perceuse-bosch",
  name: "Perceuse Bosch",
  description: "Perceuse à percussion 750 W.",
  city: "Bordeaux",
  zip_code: "33000",
  global_state: "Bon état",
  tool_type_name: "Perceuse",
  base_price: 7,
  caution: 70,
  delivery_yn: false,
  training_yn: false,
  owner_id: "11111111-1111-1111-1111-111111111111",
  owner_name: "Olivier",
  owner_role: "Owner",
  owner_is_super_loueur: true,
  images: [],
  category_id: null,
};

function parse(result: { content: { text: string }[] }): Record<string, unknown> {
  return JSON.parse(result.content[0].text);
}

describe("get_tool_details", () => {
  beforeEach(() => {
    rpc.mockReset();
    rpc.mockResolvedValue({ data: [TOOL_ROW], error: null });
  });

  it("renvoie les caractéristiques et les conditions de location", async () => {
    const details = parse(await getToolDetails({ tool_url: "https://www.toolzy.io/listings/perceuse-bosch" }));

    expect(rpc).toHaveBeenCalledWith("mcp_get_tool_details_by_slug", { p_slug: "perceuse-bosch" });
    expect(details).toMatchObject({
      name: "Perceuse Bosch",
      price_per_day: 7,
      deposit: 70,
      owner_is_pro: false,
      owner_is_super_loueur: true,
      url: "https://www.toolzy.io/listings/perceuse-bosch",
    });
  });

  it("n'expose aucune donnée personnelle du propriétaire", async () => {
    const result = await getToolDetails({ tool_url: "perceuse-bosch" });
    const details = parse(result);

    expect(details).not.toHaveProperty("owner_name");
    expect(details).not.toHaveProperty("owner_id");
    expect(result.content[0].text).not.toContain("Olivier");
    expect(result.content[0].text).not.toContain(TOOL_ROW.owner_id);
  });

  it("signale une annonce introuvable", async () => {
    rpc.mockResolvedValue({ data: [], error: null });

    const result = await getToolDetails({ tool_url: "inconnue" });

    expect(result).toMatchObject({ isError: true });
  });
});
