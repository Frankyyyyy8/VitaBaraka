/**
 * Reversible development-terminal presentation.
 * Removing this file and its imports restores ordinary console/Morgan output.
 */
const color = {
  reset: "\u001b[0m",
  dim: "\u001b[2m",
  green: "\u001b[38;2;23;76;54m",
  teal: "\u001b[38;2;24;118;111m",
  gold: "\u001b[38;2;211;166;78m",
  red: "\u001b[38;2;196;76;76m",
  white: "\u001b[97m",
};

const paint = (value: string, tone: keyof typeof color) => `${color[tone]}${value}${color.reset}`;

export const terminal = {
  startup(port: number, clientUrl: string) {
    console.info("");
    console.info(`${paint("  ◆  VITABARAKA API", "green")}  ${paint("ready", "teal")}`);
    console.info(paint("  ─────────────────────────────────────────", "dim"));
    console.info(`  ${paint("API", "gold")}      http://localhost:${port}/api`);
    console.info(`  ${paint("Admin", "gold")}    http://localhost:${port}/admin/login`);
    console.info(`  ${paint("Client", "gold")}   ${clientUrl}`);
    console.info(`  ${paint("Database", "gold")} connected`);
    console.info(paint("  ─────────────────────────────────────────", "dim"));
    console.info(`  ${paint("Watching for changes…", "dim")}\n`);
  },

  request(method: string, url: string, status: number, milliseconds: string) {
    const tone = status >= 500 ? "red" : status >= 400 ? "gold" : "teal";
    return `  ${paint(String(status), tone)}  ${method.padEnd(6)} ${url.padEnd(34)} ${paint(`${milliseconds} ms`, "dim")}`;
  },

  error(label: string, error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`\n  ${paint("✕", "red")} ${paint(label, "white")}\n  ${paint(message, "red")}\n`);
  },
};
