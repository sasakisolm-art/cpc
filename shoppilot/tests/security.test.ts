import { createHmac, randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { missingScopes, normalizeShopDomain, verifyQueryHmac } from "@/lib/shopify/oauth";
import { verifyWebhookHmac } from "@/lib/shopify/webhooks";

const SECRET = "shpss_test_secret";

beforeAll(() => {
  process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64");
});

describe("chiffrement des jetons", () => {
  it("chiffre puis déchiffre", () => {
    const enc = encryptSecret("shpat_123");
    expect(enc).not.toContain("shpat_123");
    expect(enc.startsWith("v1.")).toBe(true);
    expect(decryptSecret(enc)).toBe("shpat_123");
  });

  it("produit un chiffré différent à chaque fois (IV aléatoire)", () => {
    expect(encryptSecret("x")).not.toBe(encryptSecret("x"));
  });

  it("rejette un chiffré altéré", () => {
    const enc = encryptSecret("shpat_123");
    const parts = enc.split(".");
    parts[3] = Buffer.from("autre-chose").toString("base64url");
    expect(() => decryptSecret(parts.join("."))).toThrow();
  });
});

describe("normalisation du domaine de boutique", () => {
  it.each([
    ["ma-boutique", "ma-boutique.myshopify.com"],
    ["Ma-Boutique.myshopify.com", "ma-boutique.myshopify.com"],
    ["https://ma-boutique.myshopify.com/admin/products", "ma-boutique.myshopify.com"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeShopDomain(input)).toBe(expected);
  });

  it.each(["", "evil.com", "ma boutique", "ma-boutique.myshopify.com.evil.com", "-x.myshopify.com", "a.b.myshopify.com"])("refuse %s", (input) => {
    expect(normalizeShopDomain(input)).toBeNull();
  });
});

function signQuery(params: Record<string, string>) {
  const message = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHmac("sha256", SECRET).update(message).digest("hex");
}

describe("signature HMAC des requêtes OAuth", () => {
  const base = { code: "abc", shop: "test.myshopify.com", state: "xyz", timestamp: "1700000000" };

  it("accepte une signature valide", () => {
    const qs = new URLSearchParams({ ...base, hmac: signQuery(base) });
    expect(verifyQueryHmac(qs, SECRET)).toBe(true);
  });

  it("refuse une signature absente ou altérée", () => {
    expect(verifyQueryHmac(new URLSearchParams(base), SECRET)).toBe(false);
    const qs = new URLSearchParams({ ...base, hmac: signQuery(base) });
    qs.set("shop", "autre.myshopify.com");
    expect(verifyQueryHmac(qs, SECRET)).toBe(false);
  });

  it("refuse une signature faite avec un autre secret", () => {
    const wrong = createHmac("sha256", "autre").update("code=abc").digest("hex");
    expect(verifyQueryHmac(new URLSearchParams({ ...base, hmac: wrong }), SECRET)).toBe(false);
  });
});

describe("signature HMAC des webhooks", () => {
  const body = JSON.stringify({ id: 1, total_price: "10.00" });
  const valid = createHmac("sha256", SECRET).update(body, "utf8").digest("base64");

  it("accepte le corps signé", () => expect(verifyWebhookHmac(body, valid, SECRET)).toBe(true));
  it("refuse un corps modifié", () => expect(verifyWebhookHmac(body.replace("10.00", "0.01"), valid, SECRET)).toBe(false));
  it("refuse sans en-tête", () => expect(verifyWebhookHmac(body, null, SECRET)).toBe(false));
});

describe("permissions accordées", () => {
  it("détecte les permissions manquantes", () => {
    expect(missingScopes("read_products,read_orders")).toEqual(["write_products", "read_inventory"]);
  });
  it("considère que write_products inclut read_products", () => {
    expect(missingScopes("write_products,read_orders,read_inventory")).toEqual([]);
  });
});
