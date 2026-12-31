import type { AgentInputContent, AgentRequest } from "@fal-ai/client";
import { createAgentSseResponse, getFalErrorDetails, getFalServerClient } from "@/lib/fal-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface StreamAttachmentInput {
  url?: string;
  kind?: "image" | "video";
  mimeType?: string;
}

interface StreamRequestBody {
  prompt?: string;
  conversationId?: string;
  imageUrls?: string[];
  attachments?: StreamAttachmentInput[];
  artifactIds?: string[];
  imageModel?: string;
  videoModel?: string;
  skills?: string[];
}

export async function POST(request: Request) {
  let body: StreamRequestBody;
  try {
    body = (await request.json()) as StreamRequestBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const prompt = body.prompt?.trim() ?? "";
  const attachments = (body.attachments ?? [])
    .filter((item): item is { url: string; kind?: "image" | "video"; mimeType?: string } =>
      Boolean(item.url?.trim()),
    )
    .map((item) => ({
      url: item.url.trim(),
      kind: item.kind ?? "image",
      mimeType: item.mimeType?.trim(),
    }));
  const legacyImageUrls = (body.imageUrls ?? []).map((u) => u.trim()).filter(Boolean);
  const artifactIds = (body.artifactIds ?? []).map((id) => id.trim()).filter(Boolean);

  if (
    !prompt &&
    attachments.length === 0 &&
    legacyImageUrls.length === 0 &&
    artifactIds.length === 0
  ) {
    return Response.json(
      { error: "Please enter a prompt or attach an image or video." },
      { status: 400 },
    );
  }

  try {
    const { agent } = getFalServerClient();

    let input: AgentRequest["input"];
    if (attachments.length > 0 || legacyImageUrls.length > 0 || artifactIds.length > 0) {
      const content: AgentInputContent[] = [];
      if (prompt) {
        content.push({ type: "input_text", text: prompt });
      }
      for (const item of attachments) {
        if (item.kind === "video") {
          content.push({
            type: "input_file",
            file_url: item.url,
            ...(item.mimeType ? { mime_type: item.mimeType } : {}),
          });
        } else {
          content.push({ type: "input_image", image_url: item.url });
        }
      }
      for (const imageUrl of legacyImageUrls) {
        content.push({ type: "input_image", image_url: imageUrl });
      }
      for (const artifactId of artifactIds) {
        content.push({ type: "fal.input_artifact", artifact_id: artifactId });
      }
      input = [{ role: "user", content }];
    } else {
      input = prompt;
    }

    const imageModel = body.imageModel?.trim() || undefined;
    const videoModel = body.videoModel?.trim() || undefined;
    const skills = (body.skills ?? []).map((s) => s.trim()).filter(Boolean);

    const preferredModels =
      imageModel || videoModel
        ? {
            ...(imageModel ? { "text-to-image": imageModel } : {}),
            ...(videoModel
              ? { "text-to-video": videoModel, "image-to-video": videoModel }
              : {}),
          }
        : undefined;

    const falOptions =
      preferredModels || skills.length > 0
        ? {
            ...(preferredModels
              ? { generation_settings_overrides: { preferredModels } }
              : {}),
            ...(skills.length > 0 ? { skills } : {}),
          }
        : undefined;

    const agentRequest: AgentRequest = {
      input,
      ...(body.conversationId ? { conversation: body.conversationId } : {}),
      ...(falOptions ? { fal: falOptions } : {}),
    };

    const stream = agent.stream(agentRequest, { signal: request.signal });
    return createAgentSseResponse(stream, request.signal);
  } catch (error) {
    const details = getFalErrorDetails(error);
    return Response.json({ error: details.message }, { status: details.status });
  }
}
