import { getFalErrorDetails, getFalServerClient } from "@/lib/fal-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Expected multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return Response.json(
      { error: "Please select an image or video file to upload." },
      { status: 400 },
    );
  }

  const isImage = file.type.startsWith("image/");
  const isVideo = file.type.startsWith("video/");

  if (!isImage && !isVideo) {
    return Response.json(
      { error: "Only image and video files are supported." },
      { status: 400 },
    );
  }

  const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size > maxBytes) {
    return Response.json(
      { error: `${isVideo ? "Video" : "Image"} must be ${isVideo ? "50 MB" : "10 MB"} or smaller.` },
      { status: 400 },
    );
  }

  try {
    const fal = getFalServerClient();
    const url = await fal.storage.upload(file);
    return Response.json({
      url,
      kind: isVideo ? "video" : "image",
      mimeType: file.type,
    });
  } catch (error) {
    const details = getFalErrorDetails(error);
    return Response.json({ error: details.message }, { status: details.status });
  }
}
