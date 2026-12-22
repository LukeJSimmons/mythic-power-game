const os = require("node:os");

const worth = ({ name, address }) =>
  (/^(en|eth|wl|Wi-Fi|WLAN)/i.test(name) ? 4 : 0) + (/^(utun|bridge|tun|tap|vmnet|docker|veth|awdl|llw)/i.test(name) ? -16 : 0)
  + (/^192\.168\./.test(address) ? 2 : /^(10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address) ? 1 : 0) + (/^169\.254\./.test(address) ? -16 : 0);

function findAddresses(port, cards = os.networkInterfaces()) {
  return Object.entries(cards)
    .flatMap(([name, ones]) => ones.map((one) => ({ ...one, name })))
    .filter((one) => one.family === "IPv4" && !one.internal && worth(one) > -8)
    .sort((a, b) => worth(b) - worth(a))
    .map(({ address }) => `http://${address}:${port}`);
}

module.exports = { findAddresses };
