import {play} from "./view092.mjs";

try {
  const response = await fetch("./Bellwake.nexus");
  if (!response.ok) throw Error("Cannot load Bellwake.nexus (" + response.status + ")");
  play(await response.json());
} catch (error) {
  document.getElementById("view").textContent = error.message;
  throw error;
}
