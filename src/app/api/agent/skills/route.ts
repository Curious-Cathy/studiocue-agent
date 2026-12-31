import { getFalErrorDetails, getFalServerClient } from "@/lib/fal-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { agent } = getFalServerClient();
    const skills = await agent.skills.list();
    return Response.json({
      available: true,
      skills: skills.filter((s) => !s.disabled),
    });
  } catch (error) {
    const details = getFalErrorDetails(error);
    return Response.json({
      available: false,
      skills: [],
      error: details.message,
    });
  }
}

interface CreateSkillBody {
  name?: string;
  description?: string;
  body?: string;
}

export async function POST(request: Request) {
  let payload: CreateSkillBody;
  try {
    payload = (await request.json()) as CreateSkillBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = payload.name?.trim() ?? "";
  const description = payload.description?.trim() ?? "";
  const body = payload.body?.trim() ?? "";

  if (!name || !description || !body) {
    return Response.json(
      { error: "Name, description, and instructions are required." },
      { status: 400 },
    );
  }

  try {
    const { agent } = getFalServerClient();
    const created = await agent.skills.create({ name, description, body });
    return Response.json(created, { status: 201 });
  } catch (error) {
    const details = getFalErrorDetails(error);
    return Response.json({ error: details.message }, { status: details.status });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return Response.json({ error: "Skill id is required." }, { status: 400 });
  }

  try {
    const { agent } = getFalServerClient();
    const result = await agent.skills.uninstall(id);
    return Response.json(result);
  } catch (error) {
    const details = getFalErrorDetails(error);
    return Response.json({ error: details.message }, { status: details.status });
  }
}
