"use client";

import { useState } from "react";
import { Settings, Save } from "lucide-react";
import { useApp } from "@/app/providers/AppContext";
import { USERS } from "@/app/data/users";
import { Card, CardBody, CardHeader } from "@/app/components/ui/Card";
import { Button } from "@/app/components/ui/Button";
import { fmtDateTime, fmtGBP } from "@/app/data/helpers";

export function SystemConfig() {
  const { threshold, setThreshold, pushToast } = useApp();
  const [value, setValue] = useState<number>(threshold.value);
  const [percent, setPercent] = useState<number>(threshold.percentOfCreditLimit);

  const dirty = value !== threshold.value || percent !== threshold.percentOfCreditLimit;

  const handleSave = () => {
    if (!dirty) return;
    setThreshold(value, percent);
    pushToast({
      tone: "success",
      message: `Threshold updated to ${fmtGBP(value)} / ${percent}%`,
    });
  };

  return (
    <div className="mx-auto max-w-[1100px] px-6 py-6 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--color-crown-navy)] flex items-center gap-2">
          <Settings size={20} /> System config
        </h1>
        <p className="text-sm text-[var(--color-muted)] mt-0.5">
          Configure the credit threshold used to flag breaches across baskets and customers.
        </p>
      </div>

      <Card>
        <CardHeader title="Credit threshold" subtitle="The platform automatically flags exposures that exceed this value." />
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wide text-[var(--color-muted)] font-semibold mb-1.5">
                Threshold value (£)
              </label>
              <input
                type="number"
                value={value}
                onChange={(e) => setValue(Number(e.target.value))}
                min={0}
                step={1000}
                className="w-full text-sm border border-[var(--color-border)] rounded-md px-3 py-2 focus:outline-none focus:border-[var(--color-crown-blue)]"
              />
              <p className="text-[11px] text-[var(--color-muted)] mt-1">
                Sites with exposure exceeding this value will be flagged with a threshold breach.
              </p>
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wide text-[var(--color-muted)] font-semibold mb-1.5">
                Threshold % of credit limit
              </label>
              <input
                type="number"
                value={percent}
                onChange={(e) => setPercent(Number(e.target.value))}
                min={0}
                max={200}
                className="w-full text-sm border border-[var(--color-border)] rounded-md px-3 py-2 focus:outline-none focus:border-[var(--color-crown-blue)]"
              />
              <p className="text-[11px] text-[var(--color-muted)] mt-1">
                Aggregate customer exposure beyond this proportion of credit limit is flagged.
              </p>
            </div>
          </div>
          <div className="mt-5 flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setValue(threshold.value);
                setPercent(threshold.percentOfCreditLimit);
              }}
              disabled={!dirty}
            >
              Reset
            </Button>
            <Button leadingIcon={<Save size={14} />} onClick={handleSave} disabled={!dirty}>
              Save
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Audit log" subtitle="History of threshold changes." />
        <CardBody className="!p-0">
          {threshold.log.length === 0 ? (
            <div className="px-5 py-6 text-sm text-[var(--color-muted)] text-center">
              No changes yet. Save a new value to begin tracking.
            </div>
          ) : (
            <table className="cgp-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Old value</th>
                  <th>New value</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {[...threshold.log].reverse().map((l, i) => (
                  <tr key={`${l.timestamp}-${i}`}>
                    <td>{USERS[l.user].name}</td>
                    <td className="tabular-nums">{fmtGBP(l.oldValue)}</td>
                    <td className="tabular-nums font-semibold">{fmtGBP(l.newValue)}</td>
                    <td>{fmtDateTime(l.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
