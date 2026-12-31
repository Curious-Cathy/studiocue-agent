import { createFalClient } from "@fal-ai/client";

const apiKey = process.env.FAL_KEY?.trim();
if (!apiKey) {
  console.error("Missing FAL_KEY. Add it to .env.local before running this script.");
  process.exit(1);
}

const prompt = process.argv.slice(2).join(" ") || "Generate a minimal photo of a blue ceramic mug on a wooden desk.";

const agent = createFalClient({
  credentials: apiKey,
}).agent;

console.log(`Sending prompt: "${prompt}"\n`);

for await (const snapshot of agent.stream({ input: prompt })) {
  console.log(
    `[seq=${snapshot.fal.sequence_number}] id=${snapshot.id} conv=${snapshot.fal.conversation_id} phase=${snapshot.fal.phase} status=${snapshot.status}`,
  );

  if (snapshot.output_text) {
    console.log(`Text: ${snapshot.output_text}`);
  }

  if (snapshot.pending_inputs.length > 0) {
    console.log("Pending inputs:", JSON.stringify(snapshot.pending_inputs, null, 2));
  }

  if (snapshot.artifacts.length > 0) {
    const urls = snapshot.artifacts.flatMap((a) => a.files?.map((f) => f.url) ?? []);
    console.log("Artifacts:", urls);
  }

  if (snapshot.error) {
    console.error("Error:", snapshot.error);
  }
}
