import { useEffect, useState } from "react";

import { Header } from "./components/Header";
import { CalendarPage } from "./pages/CalendarPage";
import { HomePage } from "./pages/HomePage";
import { LifePage } from "./pages/LifePage";
import { SocialPage } from "./pages/SocialPage";

type Theme = "light" | "dark" | "system";
type Page = "home" | "calendar" | "life" | "social";

function getPage(): Page {
  switch (window.location.hash) {
    case "#/calendar":
      return "calendar";
    case "#/life":
      return "life";
    case "#/social":
      return "social";
    default:
      return "home";
  }
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem("theme");

    if (
      savedTheme === "light" ||
      savedTheme === "dark" ||
      savedTheme === "system"
    ) {
      return savedTheme;
    }

    return "system";
  });

  const [page, setPage] = useState<Page>(getPage);

  // Theme handling
  useEffect(() => {
    localStorage.setItem("theme", theme);

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const isDark =
        theme === "dark" ||
        (theme === "system" && mediaQuery.matches);

      document.documentElement.dataset.theme = isDark ? "dark" : "light";
    };

    applyTheme();

    if (theme === "system") {
      mediaQuery.addEventListener("change", applyTheme);

      return () => {
        mediaQuery.removeEventListener("change", applyTheme);
      };
    }
  }, [theme]);

  useEffect(() => {
    const handleHashChange = () => setPage(getPage());

    window.addEventListener("hashchange", handleHashChange);

    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [page]);

  return (
    <main className="dashboard">
      <Header theme={theme} onThemeChange={setTheme} />

      {page === "home" && <HomePage />}
      {page === "calendar" && <CalendarPage />}
      {page === "life" && <LifePage />}
      {page === "social" && <SocialPage />}

      <footer className="dashboard-footer">
        <span>OneSpace</span>
        <span>Your writing, ideas and knowledge in one place.</span>
      </footer>
    </main>
  );
}
