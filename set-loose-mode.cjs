const fs = require("fs");
const p = "turbo.json";
const c = JSON.parse(fs.readFileSync(p, "utf8"));
c.envMode = "loose";
fs.writeFileSync(p, JSON.stringify(c, null, 2));
console.log("envMode set to loose");
