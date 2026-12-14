import { LoginForm } from "@/components/LoginForm";
import { K, get } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Login() {
  let nombres: string[] = [];
  try { nombres = (await get<string[]>(K.abridores)) || []; } catch { /* sin base todavía */ }
  return <LoginForm nombres={nombres} />;
}
