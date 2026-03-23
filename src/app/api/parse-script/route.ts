import { generateText, Output } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { z } from "zod";

const scriptSchema = z.object({
  title: z.string().describe("The title of the script or scene"),
  characters: z
    .array(z.string())
    .describe("List of unique character names found in the script"),
  beats: z.array(
    z.object({
      id: z.string().describe("A unique identifier for this beat"),
      character: z.string().describe("The character speaking this line"),
      line: z.string().describe("The dialogue text"),
      stageDirection: z
        .string()
        .optional()
        .describe("Any stage direction or action associated with this beat"),
    })
  ),
});

export async function POST(req: Request) {
  const { text } = await req.json();

  if (!text || typeof text !== "string") {
    return Response.json({ error: "No script text provided" }, { status: 400 });
  }

  const { experimental_output: parsed } = await generateText({
    model: anthropic("claude-sonnet-4-6"),
    output: Output.object({ schema: scriptSchema }),
    prompt: `Parse the following script/screenplay into structured data.

Rules:
- Identify ALL unique character names
- Extract every line of dialogue in order
- Include stage directions when present (parentheticals, action lines)
- Generate a unique id for each beat (use "beat-1", "beat-2", etc.)
- If the script has a title, extract it. Otherwise infer a short title.
- Preserve the exact dialogue text — do not paraphrase or summarize

Script:
${text}`,
  });

  return Response.json(parsed);
}
