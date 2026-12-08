const fs = require("fs");
const p = "packages/api/src/routers/inquiries.ts";
let c = fs.readFileSync(p, "utf8");

// Match the forRealtor block: the cursor spread followed by the old orderBy.
const oldBlock = '...(input?.cursor && { cursor: { id: input.cursor }, skip: 1 }),\n        orderBy: { createdAt: "desc" },';
const newBlock = '...(input?.cursor && { cursor: { id: input.cursor }, skip: 1 }),\n        orderBy: [{ createdAt: "desc" }, { id: "desc" }],';

if (!c.includes(oldBlock)) {
  console.error("forRealtor block not found — paste the file content so we can match it exactly");
  process.exit(1);
}
c = c.replace(oldBlock, newBlock);
fs.writeFileSync(p, c);
console.log("done");
