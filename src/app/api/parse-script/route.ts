import { generateText, Output } from "ai";
import { z } from "zod";
import { rateLimitByIP } from "@/lib/rate-limit";

const MAX_SCRIPT_LENGTH = 50_000; // ~50KB, enough for a full act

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
  const limited = rateLimitByIP(req, "parse-script", { windowMs: 60_000, max: 5 });
  if (limited) return limited;

  let body: { text?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { text } = body;

  if (!text || typeof text !== "string") {
    return Response.json({ error: "No script text provided." }, { status: 400 });
  }

  if (text.trim().length < 20) {
    return Response.json(
      { error: "Script is too short. Please paste a scene with at least a few lines of dialogue." },
      { status: 400 }
    );
  }

  if (text.length > MAX_SCRIPT_LENGTH) {
    return Response.json(
      { error: `Script is too long (${Math.round(text.length / 1000)}KB). Please limit to a single scene or act.` },
      { status: 400 }
    );
  }

  try {
    const { experimental_output: parsed } = await generateText({
      model: "anthropic/claude-sonnet-4.6",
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

    if (!parsed || !parsed.beats || parsed.beats.length === 0) {
      return Response.json(
        { error: "Could not identify any dialogue in the script. Make sure it contains character names and lines." },
        { status: 422 }
      );
    }

    if (parsed.characters.length < 2) {
      return Response.json(
        { error: "Only one character found. A scene needs at least two characters to rehearse with a partner." },
        { status: 422 }
      );
    }

    return Response.json(parsed);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return Response.json(
      { error: `Failed to parse script: ${message}` },
      { status: 500 }
    );
  }
}
