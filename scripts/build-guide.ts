// Writes docs/USER-GUIDE.md from src/lib/docs-content.ts so the page and the file never disagree.
import { writeFileSync } from "node:fs";
import { groups, guideLede, guideTitle, type Block } from "../src/lib/docs-content";

const md = (b: Block): string => {
  if ("p" in b) return b.p;
  if ("h3" in b) return `### ${b.h3}`;
  if ("ul" in b) return b.ul.map((t) => `- ${t}`).join("\n");
  if ("ol" in b) return b.ol.map((t, i) => `${i + 1}. ${t}`).join("\n");
  if ("note" in b) return `> ${b.note}`;
  if ("table" in b) return [`| ${b.table.head.join(" | ")} |`, `| ${b.table.head.map(() => "---").join(" | ")} |`, ...b.table.rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
  return `![${b.shot.alt}](..${b.shot.file.replace("/docs/", "/public/docs/")}-light.png)`;
};
let n = 0;
const out: string[] = [`# ${guideTitle}`, "", `*${guideLede}*`, "", "---", "", "## Contents", ""];
for (const g of groups) { out.push(`**${g.title}**`, ""); for (const s of g.sections) out.push(`${++n}. [${s.h}](#${s.id})`); out.push(""); }
n = 0;
for (const g of groups) for (const s of g.sections) { out.push("---", "", `<a id="${s.id}"></a>`, `## ${++n}. ${s.h}`, "", ...s.blocks.flatMap((b) => [md(b), ""])); }
writeFileSync(new URL("../docs/USER-GUIDE.md", import.meta.url), out.join("\n"));
