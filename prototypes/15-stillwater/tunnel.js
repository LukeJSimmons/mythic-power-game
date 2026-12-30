const { spawn, execFile } = require("node:child_process");
const { randomBytes } = require("node:crypto");

const newInvite = () => randomBytes(9).toString("base64url");
const findTunnelAddress = (words) => words.match(/https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/)?.[0];
const inviteLink = (address, invite) => `${address}/?invite=${invite}`;

function copy(words) {
  const clipboard = execFile("pbcopy", () => {});
  clipboard.on("error", () => {});
  clipboard.stdin.on("error", () => {});
  clipboard.stdin.end(words);
}

function openTunnel(port, invite) {
  console.log("\n  Making a link for your friends. This takes a few seconds...");
  const tunnel = spawn("cloudflared", ["tunnel", "--url", `http://127.0.0.1:${port}`], { stdio: ["ignore", "ignore", "pipe"] });
  let heard = "", link = "";
  tunnel.stderr.on("data", (chunk) => {
    if (link) return;
    heard += chunk;
    const address = findTunnelAddress(heard);
    if (!address) return;
    link = inviteLink(address, invite);
    if (process.platform === "darwin") copy(link);
    console.log(`\n  Send your friends this link (it's copied, so just paste it):\n\n  ${link}\n\n  It can take a minute to start working. It changes every time you open this.\n  Close this window to stop the game. The valley is saved.\n`);
  });
  tunnel.on("error", () => console.error("\n  I couldn't start the tunnel. Is cloudflared installed?\n  Friends can't join until it is.\n"));
  tunnel.on("exit", () => {
    if (tunnel.killed) return;
    console.error(`\n  The tunnel stopped, so friends can't reach you. Close this window and open it again.\n${link ? "" : heard.slice(-600)}`);
  });
  return tunnel;
}

module.exports = { newInvite, openTunnel, findTunnelAddress };
