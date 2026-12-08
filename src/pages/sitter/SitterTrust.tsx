import { Navigate } from "react-router-dom";

import { APPLY } from "@/data/admission";

/**
 * The 1.7 « Vérification » page let a sitter choose a real file and kept its
 * name. ETHALA 1.2 replaced it: identity is now a SIMULATION with fictional
 * specimens inside the admission application, and no real document is ever
 * chosen, captured or stored. The address stays so old links keep working.
 */
export default function SitterTrust() {
  return <Navigate to={APPLY.documents} replace />;
}
