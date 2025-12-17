import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { server } from "../../mocks/node.js";
import DashboardPage from "../DashboardPage/DashboardPage.jsx";

afterEach(() => {
  server.resetHandlers();
  cleanup();
  vi.useRealTimers();
});

function renderPage(cid = "1") {
  return render(
    <MemoryRouter initialEntries={[`/dashboard/${cid}`]}>
      <Routes>
        <Route path="/dashboard/:cid" element={<DashboardPage />} />
      </Routes>
    </MemoryRouter>
  );
}

// Reads value from a tile by finding the title text, then looking inside the closest `.tile`
function readTileValueByTitle(title) {
  const titleEl = screen.getByText(title);
  const tile = titleEl.closest(".tile");
  if (!tile) throw new Error(`Could not find .tile for "${title}"`);

  const valueEl =
    tile.querySelector('[data-testid="tile-value"]') ||
    tile.querySelector(".tileValue");

  if (!valueEl) throw new Error(`Could not find value element for "${title}"`);
  return valueEl.textContent ?? "";
}

function toNumber(text) {
  const n = Number(String(text).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

describe("DashboardPage", () => {
  it("shows loading state initially", () => {
    server.use(
      http.get("/api/campaigns/:cid", async () => {
        // keep it pending briefly so loading is visible
        await new Promise((r) => setTimeout(r, 50));
        return HttpResponse.json({ impressions: 10, clicks: 2, users: 5 });
      })
    );

    renderPage("1");

    const status = screen.getByRole("status");
    expect(status).toBeTruthy();
    expect((status.textContent || "").toLowerCase()).toContain("loading metrics");
  });

  it("renders tiles after first pull (number=0)", async () => {
    server.use(
      http.get("/api/campaigns/:cid", ({ request }) => {
        const url = new URL(request.url);
        const number = Number(url.searchParams.get("number") ?? 0);

        return HttpResponse.json({
          impressions: 10 + number,
          clicks: 2 + number,
          users: 5 + number,
        });
      })
    );

    renderPage("1");

    await screen.findByText("Total Impressions");

    expect(toNumber(readTileValueByTitle("Most Recent Impressions"))).toBe(10);
    expect(toNumber(readTileValueByTitle("Total Impressions"))).toBe(10);

    expect(toNumber(readTileValueByTitle("Current Number"))).toBe(0);
  });

  it("renders CTR tiles with %", async () => {
    server.use(
      http.get("/api/campaigns/:cid", () =>
        HttpResponse.json({ impressions: 100, clicks: 25, users: 30 })
      )
    );

    renderPage("1");

    await screen.findByText("CTR (Total)");

    const totalCtr = readTileValueByTitle("CTR (Total)");
    const recentCtr = readTileValueByTitle("Most Recent CTR");

    expect(totalCtr.includes("%")).toBe(true);
    expect(recentCtr.includes("%")).toBe(true);
  });

  it("shows error alert when API fails", async () => {
    server.use(http.get("/api/campaigns/:cid", () => HttpResponse.error()));

    renderPage("1");

    const alert = await screen.findByRole("alert");
    expect(alert).toBeTruthy();
    expect((alert.textContent || "").trim().length).toBeGreaterThan(0);
  });
});
