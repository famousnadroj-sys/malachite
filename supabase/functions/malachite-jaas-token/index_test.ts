import { inspectJaasPrivateKey } from "../_shared/jaas-key-diagnostics.ts";

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function toPkcs8Pem(der: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(der)) binary += String.fromCharCode(byte);
  const encoded = btoa(binary);
  const lines = encoded.match(/.{1,64}/g) ?? [];
  return "-----BEGIN PRIVATE KEY-----\n" + lines.join("\n") + "\n-----END PRIVATE KEY-----";
}

async function generatePrivateKeyPem(modulusLength: number): Promise<{ pem: string; publicKey: CryptoKey }> {
  const pair = await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  );
  return {
    pem: toPkcs8Pem(await crypto.subtle.exportKey("pkcs8", pair.privateKey)),
    publicKey: pair.publicKey,
  };
}

Deno.test("JaaS diagnostics identify the required 4096-bit RSA key and public fingerprint", async () => {
  const generated = await generatePrivateKeyPem(4096);
  const result = await inspectJaasPrivateKey(generated.pem, true);
  assert(result.valid, "A valid 4096-bit PKCS#8 key must import.");
  assert(result.keySizeBits === 4096, "The RSA modulus length must be 4096 bits.");
  const publicDer = await crypto.subtle.exportKey("spki", generated.publicKey);
  const digest = await crypto.subtle.digest("SHA-256", publicDer);
  const expectedFingerprint = "SHA256:" + Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  assert(
    result.publicKeyFingerprint === expectedFingerprint,
    "The derived public-key fingerprint must match the generated RSA public key.",
  );
});

Deno.test("JaaS diagnostics report smaller RSA keys without treating them as 4096-bit", async () => {
  const generated = await generatePrivateKeyPem(2048);
  const result = await inspectJaasPrivateKey(generated.pem, false);
  assert(result.valid, "A valid 2048-bit PKCS#8 key must still be parseable.");
  assert(result.keySizeBits === 2048, "The actual RSA modulus length must be reported.");
  assert(result.publicKeyFingerprint === null, "The private key fingerprint must not be derived in token mode.");
});

Deno.test("JaaS diagnostics reject malformed or non-PKCS#8 keys", async () => {
  const result = await inspectJaasPrivateKey("not-a-private-key", true);
  assert(!result.valid, "Malformed key material must fail closed.");
  assert(result.keySizeBits === null, "Invalid key material must not report a key size.");
  assert(result.publicKeyFingerprint === null, "Invalid key material must not report a fingerprint.");
});
