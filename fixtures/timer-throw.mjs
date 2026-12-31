setTimeout(() => {
  throw new Error("Timer");
});
await new Promise((resolve) => setTimeout(resolve, 5));

export const loaded = true;
