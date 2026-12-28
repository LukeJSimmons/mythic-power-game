const test = require("node:test");
const assert = require("node:assert");
const { findTunnelAddress, newInvite } = require("./tunnel.js");

test("the tunnel's address is read from what it prints, not the service it asks", () => {
  assert.equal(findTunnelAddress("INF Requesting new quick Tunnel on trycloudflare.com..."), undefined);
  assert.equal(findTunnelAddress('failed: Post "https://api.trycloudflare.com/tunnel"'), undefined);
  assert.equal(findTunnelAddress("INF |  https://quiet-river-otter.trycloudflare.com  |"), "https://quiet-river-otter.trycloudflare.com");
});

test("every invite is different and safe to put in a link", () => {
  assert.notEqual(newInvite(), newInvite());
  assert.match(newInvite(), /^[\w-]{12}$/);
});
