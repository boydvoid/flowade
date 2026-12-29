import { expect, test } from "bun:test";
import { LineReader, LineWriter } from "./lines";

test("messages survive reads and writes that stop anywhere, even inside a character", () => {
  const sent: Uint8Array[] = [];
  // Takes seven bytes a call, and nothing every third one, as a full socket does.
  let calls = 0;
  const socket = {
    write: (data: Uint8Array) => {
      if (++calls % 3 === 0) return 0;
      const part = data.subarray(0, 7);
      sent.push(Uint8Array.from(part));
      return part.length;
    },
  };
  const writer = new LineWriter(socket as never);
  const messages = [{ text: "héllo → 日本語" }, { text: "x".repeat(100) }, { text: "" }];
  for (const message of messages) writer.write(message);
  for (let n = 0; n < 200; n++) writer.flush();

  const reader = new LineReader();
  const lines = sent.flatMap((chunk) => reader.push(Buffer.from(chunk)));
  expect(lines.map((line) => JSON.parse(line))).toEqual(messages);
});
