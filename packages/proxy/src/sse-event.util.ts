export const encodeSseEvent = (data: unknown, event?: string): string => {
  const payload = `data: ${JSON.stringify(data)}\n\n`;
  return event === undefined ? payload : `event: ${event}\n${payload}`;
};
