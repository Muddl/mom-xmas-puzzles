// Runs every test with captions, then joins the recordings into evidence/run.mp4.
// Needs ffmpeg installed. To record only some tests: npm run evidence -- -g "welcome"
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";

rmSync("evidence", { recursive: true, force: true });
mkdirSync("evidence");
const env = { ...process.env, EVIDENCE: "1" };
if (spawnSync("npx", ["bddgen"], { stdio: "inherit", env }).status) process.exit(1); // it has to know that this run is recorded
// Recorded tests mostly wait for their captions to be read, so six can run at once.
const run = spawnSync("npx", ["playwright", "test", "--project=phone", "--workers=6", ...process.argv.slice(2)], { stdio: "inherit", env });

const report = JSON.parse(readFileSync("test-results/results.json"));
const specs = [];
(function walk(suites) {
  for (const s of suites) { specs.push(...(s.specs || [])); walk(s.suites || []); }
})(report.suites);

const clips = [], summary = [];
for (const spec of specs) {
  const result = spec.tests[0].results.at(-1);
  summary.push(`${result.status.padEnd(8)} ${spec.title}`);
  // A test that opens a new tab has a video for each; the app's is the biggest.
  const video = result.attachments.filter((a) => a.name === "video")
    .sort((a, b) => statSync(b.path).size - statSync(a.path).size)[0];
  if (video && result.status !== "skipped") clips.push(video.path);
}
writeFileSync("evidence/results.txt", summary.join("\n") + "\n");
if (!clips.length) process.exit(run.status || 1);

const same = "scale=390:844:force_original_aspect_ratio=decrease,pad=390:844:(ow-iw)/2:0:white,setsar=1,fps=25";
const joined = clips.map((_, i) => `[${i}:v]${same}[v${i}]`).join(";") +
  ";" + clips.map((_, i) => `[v${i}]`).join("") + `concat=n=${clips.length}[out]`;
const made = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...clips.flatMap((c) => ["-i", c]),
  "-filter_complex", joined, "-map", "[out]", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "evidence/run.mp4"],
  { stdio: "inherit" });
process.exit(run.status || made.status);
