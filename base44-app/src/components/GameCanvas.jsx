import { useEffect, useRef } from "react";
import { GAME_HTML, mountGame } from "@/game/engine";

// Mounts the canvas game. `send` and `onExit` may change between renders; the game always calls the latest.
export function GameCanvas({ mode, send, onExit, apiRef }) {
  const ref = useRef(null);
  const sendRef = useRef(send);
  const exitRef = useRef(onExit);

  useEffect(() => {
    sendRef.current = send;
    exitRef.current = onExit;
  });

  useEffect(() => {
    const el = ref.current;
    el.innerHTML = GAME_HTML;
    document.body.classList.add("mg-on");
    const api = mountGame(el, {
      mode,
      send: (msg) => sendRef.current?.(msg),
      onExit: () => exitRef.current?.(),
    });
    if (apiRef) apiRef.current = api;
    return () => {
      api.destroy();
      el.innerHTML = "";
      document.body.classList.remove("mg-on");
      if (apiRef) apiRef.current = null;
    };
  }, [mode, apiRef]);

  return <div ref={ref} className="mg" />;
}
