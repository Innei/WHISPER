import { createBrowserRouter } from "react-router";
import { AppShell } from "~/components/layout/AppShell";
import { ErrorView } from "~/components/feedback/ErrorView";
import { OverviewPage } from "~/pages/Overview";
import { EventsPage } from "~/pages/Events";
import { TypesPage } from "~/pages/Types";
import { RoutingsPage } from "~/pages/Routings";
import { SettingsPage } from "~/pages/Settings";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    errorElement: <ErrorView />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: "events", element: <EventsPage /> },
      { path: "types", element: <TypesPage /> },
      { path: "routings", element: <RoutingsPage /> },
      { path: "settings", element: <SettingsPage /> },
    ],
  },
]);
