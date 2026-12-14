import { Outlet } from "react-router";
import { IconRail } from "./IconRail";
import { ServerDownBanner } from "./ServerDownBanner";
import { Toasts } from "./Toasts";

export function AppLayout() {
  return (
    <div className="app">
      <div className="rail-col">
        <IconRail />
      </div>
      <main className="app-main">
        <ServerDownBanner />
        <Outlet />
      </main>
      <Toasts />
    </div>
  );
}
