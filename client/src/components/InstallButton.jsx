import { Download } from "lucide-react";
import { useInstall } from "../hooks/usePwa";

export default function InstallButton({ className = "btn btn-ghost btn-sm", compact = false }) {
  const { canInstall, install } = useInstall();
  if (!canInstall) return null;
  return (
    <button className={className} onClick={install} title="Instalar PrestaLab en este dispositivo" aria-label="Instalar app">
      <Download size={compact ? 20 : 16} /> {!compact && "Instalar app"}
    </button>
  );
}
