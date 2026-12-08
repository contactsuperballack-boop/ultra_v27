const fs = require("fs");
const p = "packages/api/src/routers/inquiries.ts";
let c = fs.readFileSync(p, "utf8");
const oldStr = 'orderBy: { createdAt: "desc" },';
const newStr = 'orderBy: [{ createdAt: "desc" }, { id: "desc" }],';
if (!c.includes(oldStr)) {
  console.error("old orderBy line not found");
  process.exit(1);
}
c = c.replace(oldStr, newStr);
fs.writeFileSync(p, c);
console.log("done");
