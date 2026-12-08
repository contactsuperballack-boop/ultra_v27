const fs = require("fs");
const v24 = fs.readFileSync("C:/projects/ultra_24/.env", "utf8");
const m = v24.match(/JWT_SECRET="([^"]+)"/);
if (!m) { console.error("JWT_SECRET not found in v24"); process.exit(1); }
const files = ["C:/projects/ultra_27/.env", "C:/projects/ultra_27/packages/db/.env"];
for (const p of files) {
  let c = fs.readFileSync(p, "utf8");
  c = c.replace(/postgresql:\/\/[^@]*@/, "postgresql://ultra:ultra_dev_password@");
  c = c.replace(/JWT_SECRET="[^"]*"/, 'JWT_SECRET="' + m[1] + '"');
  c = c.replace(/EXPECTED_MIGRATION="[^"]*"/, 'EXPECTED_MIGRATION="20261207100000_moderation_log_system_actor"');
  fs.writeFileSync(p, c);
  console.log("updated", p);
}
