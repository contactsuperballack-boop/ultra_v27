const fs = require("fs");
const p = "apps/web/next.config.js";
let c = fs.readFileSync(p, "utf8");
const marker = "HOME_SERVICES FLAG AT BUILD:";
if (c.includes(marker)) {
  console.log("debug log already present — skipping");
  process.exit(0);
}
// Insert the log at the very top of the file
const logLine = "console.log('HOME_SERVICES FLAG AT BUILD:', process.env.NEXT_PUBLIC_HOME_SERVICES_ENABLED);\n";
fs.writeFileSync(p, logLine + c);
console.log("debug log added to next.config.js");
