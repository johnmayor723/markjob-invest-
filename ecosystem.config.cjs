// PM2 process file for the Easyhostnet VPS: `pm2 start ecosystem.config.cjs`
module.exports = {
  apps: [
    { name: "markjob-api", cwd: "./apps/api", script: "dist/index.js", env: { NODE_ENV: "production" }, max_memory_restart: "400M" },
    { name: "markjob-web", cwd: "./apps/web", script: "node_modules/next/dist/bin/next", args: "start -p 3000", env: { NODE_ENV: "production" }, max_memory_restart: "600M" },
  ],
};
