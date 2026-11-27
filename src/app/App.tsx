import { useEffect } from "react";
import { RouterProvider } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import { router } from "./router";

export function App() {
  useEffect(() => {
    // Tests can wait for this marker before using the UI or calling mocked APIs.
    document.documentElement.dataset.kurioReady = "true";
    return () => { delete document.documentElement.dataset.kurioReady; };
  }, []);

  const handleSkipClick = (event: MouseEvent<HTMLAnchorElement>) => {
    // Capture the click before the router can interpret the fragment as navigation.
    event.preventDefault();
    event.stopPropagation();

    const main = document.getElementById("main-content");
    if (!main) return;

    main.setAttribute("tabindex", "-1");
    main.focus({ preventScroll: true });
    main.scrollIntoView({ block: "start" });
    window.history.replaceState(null, "", "#main-content");
  };

  return (
    <>
      <a
        className="skip-to-content"
        href="#main-content"
        onClickCapture={handleSkipClick}
      >
        Pular para o conteúdo
      </a>
      <RouterProvider router={router} />
    </>
  );
}
