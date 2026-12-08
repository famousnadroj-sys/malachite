export type JaaSPrivateKeyDiagnostics = {
  valid: boolean;
  keySizeBits: number | null;
  publicKeyFingerprint: string | null;
};

export async function inspectJaasPrivateKey(
  pem: string,
  includePublicFingerprint = false,
): Promise<JaaSPrivateKeyDiagnostics> {
  try {
    const normalized = pem.replace(/\\n/g, "\n").trim();
    if (!normalized.includes("-----BEGIN PRIVATE KEY-----")) {
      return { valid: false, keySizeBits: null, publicKeyFingerprint: null };
    }
    const body = normalized
      .replace("-----BEGIN PRIVATE KEY-----", "")
      .replace("-----END PRIVATE KEY-----", "")
      .replace(/\\s/g, "");
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    const privateKey = await crypto.subtle.importKey(
      "pkcs8",
      bytes.buffer,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      includePublicFingerprint,
      ["sign"],
    );
    const algorithm = privateKey.algorithm as RsaHashedKeyAlgorithm;
    const keySizeBits = typeof algorithm.modulusLength === "number"
      ? algorithm.modulusLength
      : null;

    if (!includePublicFingerprint) {
      return { valid: keySizeBits !== null, keySizeBits, publicKeyFingerprint: null };
    }

    const privateJwk = await crypto.subtle.exportKey("jwk", privateKey);
    if (!privateJwk.n || !privateJwk.e) {
      return { valid: false, keySizeBits, publicKeyFingerprint: null };
    }
    const publicKey = await crypto.subtle.importKey(
      "jwk",
      {
        kty: "RSA",
        n: privateJwk.n,
        e: privateJwk.e,
        alg: "RS256",
        ext: true,
        key_ops: ["verify"],
      },
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      true,
      ["verify"],
    );
    const publicDer = await crypto.subtle.exportKey("spki", publicKey);
    const digest = await crypto.subtle.digest("SHA-256", publicDer);
    const fingerprint = Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
    return {
      valid: keySizeBits !== null,
      keySizeBits,
      publicKeyFingerprint: "SHA256:" + fingerprint,
    };
  } catch {
    return { valid: false, keySizeBits: null, publicKeyFingerprint: null };
  }
}
