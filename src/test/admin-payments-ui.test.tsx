import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PaymentsTable } from "@/components/admin/AdminTables";
import type { AdminData } from "@/lib/account.types";

const payment: AdminData["payments"][number] = {
  id: "test-payment", userId: "test-user", userName: "Test User", userPhone: "255712345678",
  kind: "deposit", amount: 15000, reference: "INV-TEST", providerReference: "provider-test",
  status: "cancelled", createdAt: "2026-12-31T12:00:00Z", phone: "255712345678",
};
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe("Admin Paid cards", () => {
  it("shows Cancelled Paid inline with warning and requires received-money confirmation", () => {
    const onPaid = vi.fn(); const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<PaymentsTable payments={[payment]} pending={false} onPaid={onPaid} />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText(/Cancelled: weka Paid tu/)).toBeInTheDocument();
    const checkbox = screen.getByRole("checkbox"); expect(checkbox).toBeRequired();
    const reason = screen.getByRole("textbox"); expect(reason).toBeRequired();
    fireEvent.change(reason, { target: { value: "Nimehakiki pesa reference 123" } }); fireEvent.click(checkbox);
    fireEvent.click(screen.getByRole("button", { name: "Paid" }));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("ONYO: Muamala huu ni Cancelled"));
    expect(onPaid).toHaveBeenCalledWith(payment.id, "Nimehakiki pesa reference 123");
  });
  it("does not submit when admin declines the final warning", () => {
    const onPaid = vi.fn(); vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<PaymentsTable payments={[payment]} pending={false} onPaid={onPaid} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Test evidence" } }); fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Paid" })); expect(onPaid).not.toHaveBeenCalled();
  });
  it.each(["success", "failed"])("does not offer a Paid action for %s", (status) => {
    render(<PaymentsTable payments={[{ ...payment, status }]} pending={false} onPaid={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Paid" })).not.toBeInTheDocument();
  });
});
