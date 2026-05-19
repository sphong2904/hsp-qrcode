"use client";

import { useEffect, useState } from "react";

export function useMobileOptionsExpanded() {
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setExpanded(!media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return [expanded, setExpanded] as const;
}
