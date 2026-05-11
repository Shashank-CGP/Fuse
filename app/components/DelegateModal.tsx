"use client";

import { useState } from "react";
import { X, UserPlus } from "lucide-react";
import { useApp } from "@/app/providers/AppContext";
import { USERS } from "@/app/data/users";
import type { Customer, UserId } from "@/app/data/types";
import { Button } from "@/app/components/ui/Button";
import { Avatar } from "@/app/components/ui/Avatar";

const DELEGATABLE: UserId[] = ["emma", "icie", "sarah", "tom", "carissa"];

export function DelegateModal({
  basketId,
  customer,
  onClose,
}: {
  basketId: string;
  customer: Customer;
  onClose: () => void;
}) {
  const { delegateCustomer, pushToast } = useApp();
  const [selected, setSelected] = useState<UserId | "">(customer.assignedTo ?? "");
  const [note, setNote] = useState("");

  const handleConfirm = () => {
    if (!selected) return;
    delegateCustomer(basketId, customer.id, selected as UserId, note || undefined);
    pushToast({
      tone: "success",
      message: `${customer.name} delegated to ${USERS[selected as UserId].name}`,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-[var(--color-crown-navy)]/40">
      <div className="bg-white rounded-lg shadow-xl border border-[var(--color-border)] w-[460px] max-w-[92vw]">
        <div className="px-5 py-4 border-b border-[var(--color-border)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus size={16} className="text-[var(--color-crown-blue)]" />
            <h2 className="text-[15px] font-semibold text-[var(--color-crown-navy)]">
              Delegate customer
            </h2>
          </div>
          <button onClick={onClose} className="text-[var(--color-muted)] hover:text-[var(--color-body)]">
            <X size={16} />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <div className="text-[11px] uppercase tracking-wide text-[var(--color-muted)] font-semibold mb-1">
              Customer
            </div>
            <div className="text-sm font-medium">{customer.name}</div>
            <div className="text-xs text-[var(--color-muted)]">Reg. {customer.companyReg}</div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wide text-[var(--color-muted)] font-semibold mb-1.5">
              Assign to
            </label>
            <div className="grid grid-cols-1 gap-1.5">
              {DELEGATABLE.map((id) => {
                const u = USERS[id];
                const active = selected === id;
                return (
                  <button
                    key={id}
                    onClick={() => setSelected(id)}
                    className={[
                      "flex items-center gap-3 px-3 py-2 rounded-md border text-left transition",
                      active
                        ? "border-[var(--color-crown-blue)] bg-[var(--color-crown-blue-50)]"
                        : "border-[var(--color-border)] hover:border-[var(--color-crown-blue)]",
                    ].join(" ")}
                  >
                    <Avatar userId={id} size={28} />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-[var(--color-body)]">{u.name}</div>
                      <div className="text-[11px] text-[var(--color-muted)]">{u.role}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wide text-[var(--color-muted)] font-semibold mb-1.5">
              Note (optional)
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="e.g. Please prioritise this — exposure breaches threshold."
              className="w-full text-sm border border-[var(--color-border)] rounded-md px-3 py-2 focus:outline-none focus:border-[var(--color-crown-blue)]"
            />
          </div>
        </div>
        <div className="px-5 py-3 border-t border-[var(--color-border)] flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleConfirm} disabled={!selected}>
            Delegate
          </Button>
        </div>
      </div>
    </div>
  );
}
