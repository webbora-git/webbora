// Writes docs/USER-GUIDE.md from src/lib/docs-content.ts so the page and the file never disagree.
import { writeFileSync } from "node:fs";
import { guide, guideLede, guideTitle } from "../src/lib/docs-content";

const out: string[] = [`# ${guideTitle}`, "", guideLede, "", "## Contents", "", ...guide.map((s) => `- [${s.h}](#${s.id})`), ""];
for (const s of guide) {
  out.push(`<a id="${s.id}"></a>`, `## ${s.h}`, "", s.intro, "");
  if (s.steps) out.push(...s.steps.map((t, i) => `${i + 1}. ${t}`), "");
  if (s.notes) out.push(...s.notes.map((t) => `> ${t}`), "");
  if (s.shot) out.push(`![${s.shot.alt}](..${s.shot.file.replace("/docs/", "/public/docs/")})`, "");
}
writeFileSync(new URL("../docs/USER-GUIDE.md", import.meta.url), out.join("\n"));
