// A tiny srtomy-api for the calls the Next server makes during the e2e
// (Playwright can only intercept the browser's). It answers the landing's
// catalog with the plans of tests/public-plans.json and 404 to anything else.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const port = Number(process.env.E2E_API_PORT ?? 8089);
const plans = readFileSync(new URL("./public-plans.json", import.meta.url));

createServer((request, response) => {
  if (request.method === "GET" && request.url === "/v1/public/plans") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(plans);
    return;
  }
  response.writeHead(request.url === "/health" ? 200 : 404).end();
}).listen(port);
