// Uploads the built Chrome zip to the Chrome Web Store and submits it for review.
// Env: CWS_SERVICE_ACCOUNT (JSON key), CWS_PUBLISHER_ID, CWS_EXTENSION_ID.
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";

const { CWS_SERVICE_ACCOUNT, CWS_PUBLISHER_ID, CWS_EXTENSION_ID } = process.env;
if (!CWS_SERVICE_ACCOUNT) {
  console.log("CWS_SERVICE_ACCOUNT is not set, skipping.");
  process.exit(0);
}
const zip = process.argv[2];
const account = JSON.parse(CWS_SERVICE_ACCOUNT);
const item = `publishers/${CWS_PUBLISHER_ID}/items/${CWS_EXTENSION_ID}`;
const api = "https://chromewebstore.googleapis.com";

async function call(url, options) {
  const res = await fetch(url, options);
  const body = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${url}\n${body}`);
  return JSON.parse(body);
}

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const now = Math.floor(Date.now() / 1000);
const claims = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
  iss: account.client_email,
  scope: "https://www.googleapis.com/auth/chromewebstore",
  aud: "https://oauth2.googleapis.com/token",
  iat: now,
  exp: now + 3600,
})}`;
const signature = createSign("RSA-SHA256").update(claims).sign(account.private_key, "base64url");
const { access_token } = await call("https://oauth2.googleapis.com/token", {
  method: "POST",
  body: new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion: `${claims}.${signature}`,
  }),
});
const headers = { Authorization: `Bearer ${access_token}` };

let { uploadState } = await call(`${api}/upload/v2/${item}:upload`, {
  method: "POST",
  headers,
  body: readFileSync(zip),
});
for (let i = 0; uploadState.endsWith("IN_PROGRESS") && i < 30; i++) {
  await new Promise((resolve) => setTimeout(resolve, 10000));
  ({ lastAsyncUploadState: uploadState } = await call(`${api}/v2/${item}:fetchStatus`, { headers }));
}
if (uploadState !== "SUCCEEDED") throw new Error(`Upload ended as ${uploadState}`);

const result = await call(`${api}/v2/${item}:publish`, { method: "POST", headers });
console.log("Submitted to the Chrome Web Store:", result.state);
