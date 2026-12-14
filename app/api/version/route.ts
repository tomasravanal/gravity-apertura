import { K, mget } from "@/lib/store";
import { json } from "@/lib/servidor";

export const dynamic = "force-dynamic";

// Lectura mínima (1 operación): los teléfonos preguntan esto y solo recargan si cambió.
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  const [v, vl] = await mget(id ? [K.version(id), K.versionLista] : [K.versionLista, K.versionLista]);
  return json({ v: Number(id ? v || 0 : 0), vl: Number(vl || 0) });
}
