// PM2 config for the VPS. Copy it to ~/gbs-app/ecosystem.config.js (user gbsadmin),
// self-hosting/06_deploy-release.sh restarts the app with it.
module.exports = {
  apps: [
    {
      name: "gbs",
      cwd: "/home/gbsadmin/gbs-app/current",
      script: "server.js",
      exec_mode: "fork",
      instances: 1,
      max_memory_restart: "800M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
        HOSTNAME: "127.0.0.1",
      },
    },
  ],
}
