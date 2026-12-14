import { isAllowedWebPushEndpoint } from "./push-endpoint.ts";

function assert(value: boolean, message: string) {
  if (!value) throw new Error(message);
}

Deno.test("accepts supported browser push providers", () => {
  assert(isAllowedWebPushEndpoint("https://fcm.googleapis.com/fcm/send/abc123"), "FCM endpoint rejected");
  assert(isAllowedWebPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/abc123"), "Mozilla endpoint rejected");
  assert(isAllowedWebPushEndpoint("https://web.push.apple.com/abc123"), "Apple endpoint rejected");
  assert(isAllowedWebPushEndpoint("https://wns2-example.notify.windows.com/w/?token=abc123"), "Windows endpoint rejected");
});

Deno.test("rejects insecure, local, credentialed and untrusted endpoints", () => {
  for (const endpoint of [
    "http://fcm.googleapis.com/fcm/send/abc123",
    "https://localhost/internal",
    "https://127.0.0.1/internal",
    "https://169.254.169.254/latest/meta-data",
    "https://evil.example/push",
    "https://user:pass@fcm.googleapis.com/fcm/send/abc123",
    "https://fcm.googleapis.com:8443/fcm/send/abc123",
    "https://fcm.googleapis.com./fcm/send/abc123",
    "https://fcm.googleapis.com/fcm/send/abc123#fragment",
  ]) {
    assert(!isAllowedWebPushEndpoint(endpoint), "Unsafe endpoint accepted: " + endpoint);
  }
});

Deno.test("rejects endpoints that exceed the storage bound", () => {
  assert(!isAllowedWebPushEndpoint("https://fcm.googleapis.com/" + "x".repeat(2050)), "Oversized endpoint accepted");
});
