import registry from "../../../../registry.json";

export const dynamic = "force-static";

export function GET() {
  return Response.json(registry);
}
