import assert from "node:assert/strict";
import { test } from "vite-plus/test";
import { domainGrants, parseConfig } from "../src/config.js";
import { classifyProxyTarget } from "../src/policy-proxy.js";

test("parses allowedDomains and refuses a domain without ports or with one label", () => {
  const config = parseConfig({
    allowedDomains: [{ domain: "Intranet.Example.", ports: [443, "8000-8099"] }],
  });
  assert.deepEqual(config.allowedDomains, [
    {
      domain: "intranet.example",
      ports: [
        [443, 443],
        [8000, 8099],
      ],
    },
  ]);
  assert.deepEqual(parseConfig({}).allowedDomains, []);
  assert.throws(() => parseConfig({ allowedDomains: {} }), /must be an array/);
  assert.throws(() => parseConfig({ allowedDomains: [{ domain: "intranet.example" }] }), /ports/);
  for (const domain of ["localhost", "*.example.com", "10.0.0.1", "a..b", "", "exa mple.com"]) {
    assert.throws(
      () => parseConfig({ allowedDomains: [{ domain, ports: [443] }] }),
      /DNS name/,
      domain,
    );
  }
});

test("a domain grant allows the domain and names under it on its ports, and nothing else", async () => {
  const grants = domainGrants(
    parseConfig({ allowedDomains: [{ domain: "corp.example", ports: [443, "50000-50099"] }] })
      .allowedDomains,
  );
  const privateLookup = async () => [{ address: "10.1.2.3", family: 4 }];
  const check = (url, lookup = privateLookup) => classifyProxyTarget(url, { grants, lookup });

  assert.equal((await check("https://corp.example/")).allowed, true);
  assert.equal((await check("https://sap.dev.corp.example/")).allowed, true);
  assert.equal((await check("http://host.corp.example:50013/")).allowed, true);
  assert.equal(
    (await check("https://host.corp.example:8443/")).allowed,
    false,
    "port outside the list",
  );
  assert.equal(
    (await check("https://notcorp.example/")).allowed,
    false,
    "a suffix that is not a label boundary",
  );
  assert.equal((await check("https://corp.example.evil.test/")).allowed, false);
  assert.equal(
    (await check("https://corp.example/", async () => [{ address: "127.0.0.1", family: 4 }]))
      .allowed,
    false,
    "loopback stays with allowedOrigins",
  );
  assert.equal((await check("https://other.test/")).allowed, false);
});

test("a Unicode domain is kept in its xn-- form, which Chrome asks for, and one that cannot convert is refused", async () => {
  const { allowedDomains } = parseConfig({
    allowedDomains: [{ domain: "Bücher.Example.", ports: [443] }],
  });
  assert.equal(allowedDomains[0].domain, "xn--bcher-kva.example");
  const lookup = async () => [{ address: "10.1.2.3", family: 4 }];
  const grants = domainGrants(allowedDomains);
  for (const url of ["https://bücher.example/", "https://shop.xn--bcher-kva.example/"]) {
    assert.equal((await classifyProxyTarget(url, { grants, lookup })).allowed, true, url);
  }
  for (const domain of ["bü%cher.example", "bücher .example"]) {
    assert.throws(
      () => parseConfig({ allowedDomains: [{ domain, ports: [443] }] }),
      /DNS name/,
      domain,
    );
  }
});
