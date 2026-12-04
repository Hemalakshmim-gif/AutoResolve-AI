import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { createUser } from "../auth/service.js";

async function readHidden(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new Error("Run this command in an interactive terminal so the password can be entered without echo.");
  }
  stdout.write(prompt);
  stdin.setRawMode(true);
  stdin.resume();
  return new Promise((resolve, reject) => {
    let value = "";
    const onData = (chunk) => {
      for (const character of chunk.toString()) {
        if (character === "\u0003") {
          stdin.off("data", onData);
          stdin.setRawMode(false);
          stdout.write("\n");
          reject(new Error("Cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          stdin.off("data", onData);
          stdin.setRawMode(false);
          stdout.write("\n");
          resolve(value);
          return;
        }
        if (character === "\u0008" || character === "\u007f") value = value.slice(0, -1);
        else if (character >= " ") value += character;
      }
    };
    stdin.on("data", onData);
  });
}

try {
  const readline = createInterface({ input: stdin, output: stdout });
  const fullName = await readline.question("Engineer full name: ");
  const email = await readline.question("Engineer work email: ");
  readline.close();
  const password = await readHidden("Password (12+ characters, hidden): ");
  const confirmation = await readHidden("Confirm password (hidden): ");
  if (password !== confirmation) throw new Error("The passwords do not match.");
  const user = await createUser({ fullName, email, password, role: "engineer" });
  console.log(`Engineer account created for ${user.email}. The password was stored only as a salted scrypt hash.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
