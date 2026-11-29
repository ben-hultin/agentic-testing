import type { ServerResponse } from "node:http";

export type HangRegistry = {
  add: (res: ServerResponse) => void;
  release: () => void;
};

export const createHangRegistry = (): HangRegistry => {
  const hanging = new Set<ServerResponse>();
  return {
    add: (res: ServerResponse): void => {
      hanging.add(res);
      res.on("close", () => {
        hanging.delete(res);
      });
    },
    release: (): void => {
      for (const res of hanging) {
        if (!res.writableEnded) {
          res.destroy();
        }
      }
      hanging.clear();
    },
  };
};
