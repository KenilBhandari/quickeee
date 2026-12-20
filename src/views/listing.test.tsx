import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ListingClient } from "./ListingClient";
import { Header } from "@/components/layout/Header";
import { ToastViewport } from "@/components/layout/ToastViewport";
import { useBagStore } from "@/store/bagStore";
import { useWishlistStore } from "@/store/wishlistStore";

const nav = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
  usePathname: () => "/",
}));

beforeEach(() => {
  localStorage.clear();
  nav.push.mockClear();
  nav.replace.mockClear();
  useBagStore.setState({ lines: [], couponCode: null, lastRemoved: null });
  useWishlistStore.setState({ ids: [] });
});

describe("listing", () => {
  it("sorts by biggest discount first (star map 64% off leads)", async () => {
    render(<ListingClient />);
    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText("Sort cargo"), "discount");
    const names = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent ?? "");
    expect(names[0]).toContain("Star map print");
  });

  it("sorts price low→high", async () => {
    render(<ListingClient />);
    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText("Sort cargo"), "price-asc");
    const names = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent ?? "");
    expect(names[0]).toContain("Astronaut ice-cream bites"); // ₹199 cheapest
  });

  it("filters by category and reports the count, then clears", async () => {
    render(<ListingClient />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Desk & Home" }));
    expect(await screen.findByText(/5 artifacts in the bay/)).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Clear all" })[0]);
    expect(await screen.findByText(/18 artifacts in the bay/)).toBeInTheDocument();
  });

  it("shows the friendly empty state for a hopeless search and clears it", async () => {
    render(<ListingClient />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Search the bay"), "zzzz-no-such-cargo");
    expect(await screen.findByText("Nothing in orbit matches that.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(await screen.findByText(/18 artifacts in the bay/)).toBeInTheDocument();
  });

  it("add-to-bag through the variant sheet updates the header badge", async () => {
    render(
      <>
        <Header />
        <ListingClient />
        <ToastViewport />
      </>,
    );
    const user = userEvent.setup();
    const card = screen.getByText(/Meteorite desk weight/).closest("article") as HTMLElement;
    await user.click(within(card).getByRole("button", { name: /Add — choose edition/i }));

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("radio", { name: /Martian basalt/ }));
    await user.click(within(dialog).getByRole("button", { name: /Add to bag · ₹2,499/ }));

    expect(useBagStore.getState().lines).toEqual([
      { productId: "meteorite-weight", variantId: "mw-mars", qty: 1 },
    ]);
    expect(screen.getByLabelText("Bag, 1 item")).toBeInTheDocument();
    expect(await screen.findByText(/Added to bag — Meteorite desk weight/)).toBeInTheDocument();
  });

  it("out-of-stock variants are disabled and labelled in the sheet", async () => {
    render(<ListingClient />);
    const user = userEvent.setup();
    const card = screen.getByText(/Flight Jacket/).closest("article") as HTMLElement;
    await user.click(within(card).getByRole("button", { name: /Add — choose size/i }));
    const dialog = await screen.findByRole("dialog");
    const xl = within(dialog).getByRole("radio", { name: /XL.*Sold out in this orbit/i });
    expect(xl).toBeDisabled();
  });
});
