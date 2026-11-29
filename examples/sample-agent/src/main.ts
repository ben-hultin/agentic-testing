import { createProductionFactories } from "../services/composition";
import { runCli } from "./cli";

const run = async (): Promise<void> => {
  const code = await runCli(
    process.env,
    process.argv.slice(2),
    {
      write: (text: string): void => {
        process.stdout.write(text);
      },
      writeError: (text: string): void => {
        process.stderr.write(text);
      },
    },
    createProductionFactories(),
  );
  process.exit(code);
};

void run();
