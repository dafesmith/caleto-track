import { handleAndReturnErrorResponse } from "@/lib/api/errors";
import { reserveAIUsageCredit } from "@/lib/api/links/usage-checks";
import { withWorkspace } from "@/lib/auth";
import { anthropic } from "@ai-sdk/anthropic";
import { streamText } from "ai";
import * as z from "zod/v4";

const completionSchema = z.object({
  prompt: z.string(),
  model: z
    .enum(["claude-haiku-4-5", "claude-sonnet-4-6"])
    .optional()
    .default("claude-sonnet-4-6"),
});

// POST /api/ai/completion – Generate AI completion
export const POST = withWorkspace(async ({ req, workspace }) => {
  try {
    const {
      // comment for better diff
      prompt,
      model,
    } = completionSchema.parse(await req.json());

    // Caleto: every call counts (whichever model), reserved atomically
    // before the call so parallel requests can't go over the limit.
    await reserveAIUsageCredit(workspace);

    const result = streamText({
      model: anthropic(model),
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      maxOutputTokens: 300,
    });

    return result.toTextStreamResponse();
  } catch (error) {
    return handleAndReturnErrorResponse(error);
  }
});
