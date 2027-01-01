import { spawnCapture } from "./test-utils";

const run = (script: string) =>
  spawnCapture(process.argv0, [
    `${process.cwd()}/fixtures/timers-errors/${script}`,
  ]);

describe("timers while `require` waits", () => {
  const cases: [string, string, string[]][] = [
    [
      "should run after a timer throws",
      "timer-error.cjs",
      [
        "require threw Timer",
        "second timer ran",
        "third timer ran",
        "later timer ran",
      ],
    ],
    [
      "should run after a job throws",
      "job-error.cjs",
      ["require threw Job", "first timer ran", "second timer ran"],
    ],
    [
      "should still be possible to clear",
      "clear-pending.cjs",
      ["require threw Timer"],
    ],
    [
      "should run after an error has reached the outer require",
      "nested.cjs",
      ["require threw Timer", "second timer ran"],
    ],
    [
      "should not include one cleared before the error",
      "cleared.cjs",
      ["require threw Timer", "other timer ran"],
    ],
    [
      "should let the process exit afterwards",
      "one-loop-error.cjs",
      ["require threw Timer", "second timer ran"],
    ],
    [
      "should not start a second event loop after `require`",
      "one-loop.cjs",
      ["later timer ran"],
    ],
  ];

  for (const [name, script, lines] of cases) {
    it(name, async () => {
      const { code, stdout } = await run(script);

      expect(stdout).toBe(lines.map((line) => `${line}\n`).join(""));
      expect(code).toBe(0);
    });
  }

  it("should not run before an uncaught error is reported", async () => {
    const { code, stderr } = await run("uncaught.cjs");

    expect(stderr).toContain("Uncaught");
    expect(code).toBe(1);
  });
});
