import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BagClient } from "./BagClient";
import { CouponsClient } from "./CouponsClient";
import { CheckoutClient } from "./CheckoutClient";
import { SuccessClient } from "./SuccessClient";
import { useBagStore } from "@/store/bagStore";
import { useCheckoutStore } from "@/store/checkoutStore";
import { useOrderStore } from "@/store/orderStore";
import { useToastStore } from "@/store/toastStore";
import { pay, GatewayDeclinedError } from "@/lib/payment/mockGateway";

const nav = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
  usePathname: () => "/checkout",
}));

vi.mock("@/lib/payment/mockGateway", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/payment/mockGateway")>();
  class MockDeclined extends Error {
    constructor() {
      super("Your bank declined this payment. You haven't been charged.");
      this.name = "GatewayDeclinedError";
    }
  }
  return {
    ...actual,
    GatewayDeclinedError: MockDeclined,
    pay: vi.fn(async () => ({ status: "success" as const })),
  };
});

const mockedPay = vi.mocked(pay);

function seedBag() {
  useBagStore.setState({
    lines: [{ productId: "meteorite-weight", variantId: "mw-lunar", qty: 1 }],
    couponCode: null,
    lastRemoved: null,
  });
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  mockedPay.mockResolvedValue({ status: "success" });
  useBagStore.setState({ lines: [], couponCode: null, lastRemoved: null });
  useToastStore.setState({ messages: [] });
  useOrderStore.setState({ order: null });
  useCheckoutStore.setState({ lastPayment: null, selectedAddressId: "addr-home" });
});

describe("bag", () => {
  it("stepper, breakdown and undo-after-remove behave", async () => {
    seedBag();
    const user = userEvent.setup();
    render(<BagClient />);
    expect(await screen.findByText("Amount payable")).toBeInTheDocument();
    // ₹2,499 subtotal → free delivery, payable ₹2,499 (shown in summary + sticky bar)
    expect(screen.getAllByText("₹2,499").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /Increase quantity of Meteorite/ }));
    expect(useBagStore.getState().lines[0].qty).toBe(2);
    expect((await screen.findAllByText("₹4,998")).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(await screen.findByText(/Meteorite desk weight/)).toBeInTheDocument(); // undo banner names it
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(useBagStore.getState().lines).toHaveLength(1);
    expect(useBagStore.getState().lines[0].qty).toBe(2);
  });

  it("empty bag shows the custom empty state", async () => {
    render(<BagClient />);
    expect(await screen.findByText("Your crate is floating empty.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Browse the salvage bay/ })).toBeInTheDocument();
  });
});

describe("full happy path: bag → coupon → UPI checkout → success → continue clears bag", () => {
  it("totals agree on bag, checkout pay button and success receipt", async () => {
    seedBag(); // ₹2,499
    const user = userEvent.setup();

    // --- coupons: SAVE15 (15% = 374 → capped 300) is the best offer
    const coupons = render(<CouponsClient />);
    expect(await screen.findByText("Best offer")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apply SAVE15" }));
    expect(useBagStore.getState().couponCode).toBe("SAVE15");
    expect(nav.push).toHaveBeenCalledWith("/bag");
    coupons.unmount();

    // --- checkout: pay button shows ₹2,499 − ₹300 = ₹2,199, disabled until a method is valid
    const checkout = render(<CheckoutClient />);
    // desktop summary + mobile bar both render a Pay button (one is CSS-hidden per viewport)
    const payBtn = (await screen.findAllByRole("button", { name: /Pay ₹2,199/ }))[0];
    expect(payBtn).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: /Google Pay/ }));
    expect(payBtn).toBeEnabled();
    await user.click(payBtn);
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/success"));
    expect(mockedPay).toHaveBeenCalledTimes(1);
    checkout.unmount();

    // --- success: snapshot amount matches what the pay button said
    render(<SuccessClient />);
    expect(await screen.findByText(/Order confirmed/)).toBeInTheDocument();
    expect(screen.getAllByText("₹2,199").length).toBeGreaterThan(0);
    expect(screen.getByText(/UPI · Google Pay/)).toBeInTheDocument();
    expect(useOrderStore.getState().order?.totals.amountPayable).toBe(2199);

    await user.click(screen.getByRole("button", { name: /Continue shopping/ }));
    expect(useBagStore.getState().lines).toEqual([]);
    expect(useBagStore.getState().couponCode).toBeNull();
    expect(nav.push).toHaveBeenCalledWith("/");
  });
});

describe("payment failure path", () => {
  it("fail@upi declines with a kind message, bag intact, retry succeeds", async () => {
    seedBag();
    const user = userEvent.setup();
    mockedPay
      .mockRejectedValueOnce(new GatewayDeclinedError())
      .mockResolvedValue({ status: "success" });

    render(<CheckoutClient />);
    const idInput = await screen.findByLabelText(/Or pay with a UPI ID/);
    await user.type(idInput, "fail@upi");
    const payBtn = screen.getAllByRole("button", { name: /Pay ₹2,499/ })[0];
    expect(payBtn).toBeEnabled();
    await user.click(payBtn);

    expect(await screen.findByText(/You haven't been charged/)).toBeInTheDocument();
    expect(useBagStore.getState().lines).toHaveLength(1); // bag intact
    expect(nav.push).not.toHaveBeenCalledWith("/success");

    // fix the id and retry
    await user.clear(idInput);
    await user.type(idInput, "name@okaxis");
    await user.click(screen.getByRole("button", { name: "Retry payment" }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/success"));
  });

  it("Pay stays disabled until the method is valid, and a double-click calls the gateway once", async () => {
    seedBag();
    render(<CheckoutClient />);
    const payBtn = (await screen.findAllByRole("button", { name: /Pay ₹/ }))[0];
    expect(payBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("radio", { name: /PhonePe/ }));
    expect(payBtn).toBeEnabled();
    fireEvent.click(payBtn);
    fireEvent.click(payBtn); // second click lands while processing / disabled
    expect(mockedPay).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/success"));
  });
});
