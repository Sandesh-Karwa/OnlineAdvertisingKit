import { describe, it, expect, afterEach } from "vitest";
import { render, screen, within, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { server } from "../../mocks/node.js";
import CampaignListPage from "../CampaignListPage/CampaignListPage.jsx";

afterEach(() => {
  server.resetHandlers();
  cleanup();
});

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/campaigns"]}>
      <Routes>
        <Route path="/campaigns" element={<CampaignListPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("CampaignListPage", () => {
  it("shows loading state initially", () => {
    // keep request pending briefly to guarantee loading is visible
    server.use(
      http.get("/api/campaigns", async () => {
        await new Promise((r) => setTimeout(r, 50));
        return HttpResponse.json([]);
      })
    );

    renderPage();

    const status = screen.getByRole("status");
    expect(status).toBeTruthy();
    expect(status.textContent.toLowerCase()).toContain("loading campaigns");
  });

  it("renders campaigns table and links after successful fetch", async () => {
    server.use(
      http.get("/api/campaigns", () =>
        HttpResponse.json([
          { id: 1, name: "Red" },
          { id: 2, name: "Blue" },
        ])
      )
    );

    renderPage();

    const table = await screen.findByRole("table", { name: /campaign list/i });
    expect(table).toBeTruthy();

    const link1 = screen.getByRole("link", { name: "1" });
    const linkRed = screen.getByRole("link", { name: "Red" });
    expect(link1.getAttribute("href")).toBe("/dashboard/1");
    expect(linkRed.getAttribute("href")).toBe("/dashboard/1");

    const link2 = screen.getByRole("link", { name: "2" });
    const linkBlue = screen.getByRole("link", { name: "Blue" });
    expect(link2.getAttribute("href")).toBe("/dashboard/2");
    expect(linkBlue.getAttribute("href")).toBe("/dashboard/2");

    const actions = screen.getAllByRole("link", { name: /view dashboard/i });
    expect(actions.length).toBe(2);
    expect(actions[0].getAttribute("href")).toBe("/dashboard/1");
    expect(actions[1].getAttribute("href")).toBe("/dashboard/2");

    // Verify headers exist
    const headerRow = within(table).getAllByRole("row")[0];
    expect(within(headerRow).getByText("ID")).toBeTruthy();
    expect(within(headerRow).getByText("Name")).toBeTruthy();
    expect(within(headerRow).getByText("Action")).toBeTruthy();
  });

  it("shows empty state message when API returns []", async () => {
    server.use(http.get("/api/campaigns", () => HttpResponse.json([])));

    renderPage();

    await screen.findByRole("table", { name: /campaign list/i });

    const empty = screen.getByText(/no campaigns returned by api/i);
    expect(empty).toBeTruthy();
  });

  it("shows error alert when fetch fails", async () => {
    server.use(http.get("/api/campaigns", () => HttpResponse.error()));

    renderPage();

    const alert = await screen.findByRole("alert");
    expect(alert).toBeTruthy();
    // Message may vary, so just ensure it's not empty
    expect((alert.textContent || "").trim().length).toBeGreaterThan(0);
  });
});