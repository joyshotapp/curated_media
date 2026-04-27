const fs = require("fs");

function routeAlert(event) {
  const level = event.level || "warning";
  const payload = {
    routed_at: new Date().toISOString(),
    channel: level === "critical" ? "email+slack" : "email",
    event
  };
  return payload;
}

if (process.argv[1] && process.argv[1].includes("alert_router.js")) {
  const inputPath = process.argv[2];
  const event = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  const payload = routeAlert(event);
  console.log(JSON.stringify(payload, null, 2));
}

module.exports = { routeAlert };
