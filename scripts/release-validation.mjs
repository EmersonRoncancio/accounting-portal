import { spawnSync } from "node:child_process";

const predeployCommands = [
  ["npm", ["run", "format:check"]],
  ["npm", ["run", "lint"]],
  ["npm", ["test"]],
  ["npm", ["run", "test:integration"]],
  ["npx", ["playwright", "test", "--workers=1"]],
  ["npm", ["run", "build"]],
];

function readUrlArgument(flag) {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function checkHealth(url, label) {
  const healthUrl = new URL("/api/health", url);
  const response = await fetch(healthUrl, { redirect: "error" });
  const body = await response.json();

  if (!response.ok || body?.status !== "ok") {
    throw new Error(`${label} health check failed for ${healthUrl}`);
  }

  console.log(`${label} health check passed: ${healthUrl}`);
}

function runPredeployChecks() {
  for (const [command, args] of predeployCommands) {
    const result = spawnSync(command, args, { stdio: "inherit" });
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }
  }
}

function printRunbookCommands() {
  console.log(
    `Predeploy checks: ${predeployCommands.map(([command, args]) => `${command} ${args.join(" ")}`).join(" && ")}`,
  );
  console.log(
    "Preview health: npm run release:validate -- --preview-url https://<preview-url>",
  );
  console.log("Promote: vercel promote <preview-url-or-deployment-id>");
  console.log(
    "Production health: npm run release:validate -- --production-url https://<production-url>",
  );
  console.log("Vercel logs: vercel logs <production-deployment-id>");
  console.log("Rollback: vercel rollback <production-deployment-id>");
  console.log("Rollback status: vercel rollback status");
}

const previewUrl = readUrlArgument("--preview-url");
const productionUrl = readUrlArgument("--production-url");

if (process.argv.includes("--run-predeploy")) {
  runPredeployChecks();
}

if (previewUrl) {
  await checkHealth(previewUrl, "Preview");
}

if (productionUrl) {
  await checkHealth(productionUrl, "Production");
}

printRunbookCommands();
