export async function setupOffline() {
  if (!("serviceWorker" in navigator)) return;
  const host = window.location.hostname.toLowerCase();
  const previewFamily = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"].some((s) =>
    host.endsWith(s),
  );
  const previewLabel = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(host.split(".")[0] ?? "");
  const devLabel = /^project--.+-dev$/.test(host.split(".")[0] ?? "");
  const blocked =
    !import.meta.env.PROD ||
    window.self !== window.top ||
    (previewFamily && (previewLabel || devLabel)) ||
    ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"].some(
      (s) => host === s || host.endsWith(`.${s}`),
    ) ||
    new URLSearchParams(window.location.search).get("sw") === "off";
  if (blocked) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter((r) =>
          [r.active, r.waiting, r.installing].some(
            (w) => w && new URL(w.scriptURL).pathname === "/sw.js",
          ),
        )
        .map((r) => r.unregister()),
    );
    return;
  }
  const warmShell = async () => {
    if (!navigator.serviceWorker.controller) return;
    await Promise.allSettled(
      [
        "/",
        "/treinos",
        "/historico",
        "/progresso",
        "/perfil",
        "/exercicios",
        "/treino/ativo",
        "/treino/concluido",
      ].map((path) => fetch(path, { headers: { Accept: "text/html" } })),
    );
  };
  const { registerSW } = await import("virtual:pwa-register");
  registerSW({
    immediate: true,
    onRegisteredSW: () => {
      if (navigator.serviceWorker.controller) void warmShell();
      else
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          () => {
            void warmShell();
          },
          { once: true },
        );
    },
  });
}
