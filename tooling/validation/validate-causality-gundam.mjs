import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";

const root = "plugins/causality-gundam";
const manifest = JSON.parse(readFileSync(`${root}/.codex-plugin/plugin.json`, "utf8"));

if (manifest.name !== "causality-gundam") throw new Error("unexpected plugin name");
if (manifest.skills !== "./skills/") throw new Error("manifest skills path must be ./skills/");

const skillsRoot = `${root}/skills`;
const skills = readdirSync(skillsRoot).filter((name) =>
  statSync(`${skillsRoot}/${name}`).isDirectory(),
);

if (skills.length !== 8) throw new Error(`expected 8 skills, found ${skills.length}`);

for (const skill of skills) {
  if (!existsSync(`${skillsRoot}/${skill}/SKILL.md`)) {
    throw new Error(`${skill} is missing SKILL.md`);
  }
}

console.log(`validated Causality Gundam manifest and ${skills.length} packaged skills`);
