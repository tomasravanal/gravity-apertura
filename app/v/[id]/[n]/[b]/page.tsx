import { redirect } from "next/navigation";

// Antiguos QR por boulder: ahora todo pasa por el QR del gimnasio
export default function Voto() {
  redirect("/escalar");
}
