// Run by `npm version <x.y.z>` after it bumps package.json and package-lock.json.
// Writes the same version into tauri.conf.json (the installers read it there) and Cargo.toml, then updates Cargo.lock.
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const version = process.env.npm_package_version;
if (!version) {
  throw new Error("Run this through npm version, e.g. npm version 1.2.0");
}

// only the first match: the app's own version, not a dependency's
function bump(file, pattern, line) {
  const text = readFileSync(file, "utf8");
  if (!pattern.test(text)) {
    throw new Error(`No version line found in ${file}`);
  }
  writeFileSync(file, text.replace(pattern, line));
}// bump

bump("src-tauri/tauri.conf.json", /^ {2}"version": ".*",$/m, `  "version": "${version}",`);
bump("src-tauri/Cargo.toml", /^version = ".*"$/m, `version = "${version}"`);
execSync("cargo update --workspace --offline", { cwd: "src-tauri", stdio: "inherit" });
