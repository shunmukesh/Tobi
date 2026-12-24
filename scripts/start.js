const { spawn, spawnSync } = require("node:child_process");
const { usesX11Overlay } = require("../app/gnome");
// Windows needs its screen helper built first. That takes about a second, once.
require("./windows-helper").build();
// As administrator, Windows refuses Tobi a picture of the screen. Only the
// app itself is stopped: scripts that test it don't need the real screen.
if (
  process.platform === "win32" &&
  !process.argv[2] &&
  spawnSync("net", ["session"], { stdio: "ignore", windowsHide: true })
    .status === 0
) {
  console.error(
    "Tobi can’t see the screen when it starts as administrator. Start it from a normal terminal, or with Start-Tobi.cmd.",
  );
  process.exit(1);
}
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(
  require("electron"),
  [
    // Pass this here so the app doesn't have to relaunch and leave the terminal.
    ...(usesX11Overlay(env, process.platform) ? ["--ozone-platform=x11"] : []),
    process.argv[2] || ".",
    ...process.argv.slice(3),
  ],
  {
    env,
    stdio: "inherit",
  },
);
child.on("exit", (code) => (process.exitCode = code ?? 1));
