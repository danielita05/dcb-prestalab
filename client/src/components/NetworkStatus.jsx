import { useEffect, useRef, useState } from "react";
import { Wifi, WifiOff } from "lucide-react";
import { useOnline } from "../hooks/usePwa";

export default function NetworkStatus() {
  const online = useOnline();
  const [back, setBack] = useState(false);
  const wasOffline = useRef(!online);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      setBack(false);
      return;
    }
    if (wasOffline.current) {
      wasOffline.current = false;
      setBack(true);
      const t = setTimeout(() => setBack(false), 3500);
      return () => clearTimeout(t);
    }
  }, [online]);

  if (online && !back) return null;

  return (
    <div className={"network-banner " + (online ? "is-online" : "is-offline")} role="status" aria-live="polite">
      {online ? <Wifi size={18} /> : <WifiOff size={18} />}
      <span>
        {online
          ? "Conexión restablecida, ya puedes seguir trabajando."
          : "Estás sin conexión. Puedes consultar lo último que se cargó, pero no hacer cambios."}
      </span>
    </div>
  );
}
