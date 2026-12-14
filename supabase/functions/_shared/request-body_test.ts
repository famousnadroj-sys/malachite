import { readBodyLimited } from "./request-body.ts";

Deno.test("bounded reader accepts a body at the exact byte limit", async () => {
  const response = new Request("https://example.test", { method: "POST", body: "12345" });
  const result = await readBodyLimited(response, 5);
  if (result !== "12345") throw new Error("exact-limit body should be accepted");
});

Deno.test("bounded reader rejects a body above the byte limit", async () => {
  const response = new Request("https://example.test", { method: "POST", body: "123456" });
  const result = await readBodyLimited(response, 5);
  if (result !== null) throw new Error("oversized body should be rejected");
});

Deno.test("bounded reader rejects oversized declared content length before reading", async () => {
  const response = new Request("https://example.test", {
    method: "POST",
    headers: { "content-length": "9000" },
    body: "small",
  });
  const result = await readBodyLimited(response, 100);
  if (result !== null) throw new Error("oversized declared body should be rejected");
});

Deno.test("bounded reader supports an empty request body", async () => {
  const response = new Request("https://example.test", { method: "POST" });
  const result = await readBodyLimited(response, 10);
  if (result !== "") throw new Error("empty body should decode to an empty string");
});
