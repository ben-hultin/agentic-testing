import type { Server } from "node:http";
import { ProxyBindError } from "./errors";

export const listenHttpServer = (
  server: Server,
  host: string,
  port: number,
): Promise<{ port: number; url: string }> => {
  return new Promise((resolve, reject) => {
    const onError = (error: Error): void => {
      reject(new ProxyBindError(error.message));
    };
    server.once("error", onError);
    server.listen(port, host, () => {
      server.off("error", onError);
      const address = server.address();
      if (typeof address !== "object" || address === null) {
        reject(new ProxyBindError("failed to bind proxy port"));
        return;
      }
      resolve({ port: address.port, url: `http://${host}:${address.port}` });
    });
  });
};

export const closeHttpServer = (server: Server): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (!server.listening) {
      resolve();
      return;
    }
    const withIdle = server as Server & { closeAllConnections?: () => void };
    withIdle.closeAllConnections?.();
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
};
