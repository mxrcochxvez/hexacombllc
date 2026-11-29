"use client";

import type { Doc } from "@/lib/convex";
import Link from "next/link";
import type { UtmAttribution } from "@/lib/utm";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CONTRACT_STATUS_LABELS,
  leadStatusSelectOptions,
  LEAD_STATUS_LABELS,
  type ContractStatus,
  type LeadStatus,
} from "@/lib/statuses";
import { DashboardNav } from "@/components/DashboardNav";

type LeadDetail = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  business?: string;
  website?: string;
  status: LeadStatus;
  temperature: "warm" | "cool";
  source: Doc<"leads">["source"];
  attribution?: UtmAttribution;
  industry?: string;
  goal?: string;
  message?: string;
  notes?: string;
  createdAt: number;
};

type ContractDetail = {
  _id: string;
  status: ContractStatus;
  accessToken: string;
  clientName: string;
  maintenanceFeeMonthly: number;
  agreementDate?: string;
  hexacombSignerName: string;
  hexacombSignerTitle: string;
  hexacombSignedAt?: string;
  clientSignerName?: string;
  clientSignerTitle?: string;
  clientSignedAt?: string;
  sentAt?: number;
} | null;

type FormState = {
  clientName: string;
  maintenanceFeeMonthly: string;
  agreementDate: string;
  hexacombSignerName: string;
  hexacombSignerTitle: string;
  hexacombSignedAt: string;
};

export function DashboardLeadDetail({
  lead,
  contract,
  clientId,
}: {
  lead: LeadDetail;
  contract: ContractDetail;
  clientId?: string | null;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<LeadStatus>(lead.status);
  const [statusMsg, setStatusMsg] = useState("");
  const [statusPending, setStatusPending] = useState(false);

  const [form, setForm] = useState<FormState>({
    clientName: contract?.clientName || lead.business || lead.name,
    maintenanceFeeMonthly:
      contract?.maintenanceFeeMonthly !== undefined
        ? String(contract.maintenanceFeeMonthly)
        : "50",
    agreementDate: contract?.agreementDate || "",
    hexacombSignerName: contract?.hexacombSignerName || "",
    hexacombSignerTitle: contract?.hexacombSignerTitle || "Founder",
    hexacombSignedAt: contract?.hexacombSignedAt || "",
  });
  const [contractMsg, setContractMsg] = useState("");
  const [contractPending, setContractPending] = useState(false);
  const [promotePending, setPromotePending] = useState(false);
  const [promoteMsg, setPromoteMsg] = useState("");
  const [contractUrl, setContractUrl] = useState(
    contract?.status === "sent" || contract?.status === "signed"
      ? `/contract/${contract.accessToken}`
      : "",
  );

  const statusOptions = leadStatusSelectOptions(status);
  const signed = contract?.status === "signed";
  const alreadySent = contract?.status === "sent";
  const proposalAlreadySent = alreadySent || signed;
  const readOnlyContract = proposalAlreadySent;
  const canResend = alreadySent && !signed;

  async function saveStatus(next: LeadStatus) {
    setStatusMsg("");
    setStatusPending(true);
    try {
      const res = await fetch(`/api/dashboard/leads/${lead._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatusMsg(data.error || "Failed to update status.");
        return;
      }
      setStatus(next);
      setStatusMsg("Status updated.");
      router.refresh();
    } catch {
      setStatusMsg("Failed to update status.");
    } finally {
      setStatusPending(false);
    }
  }

  function payloadFromForm() {
    return {
      clientName: form.clientName.trim(),
      maintenanceFeeMonthly: Number(form.maintenanceFeeMonthly),
      agreementDate: form.agreementDate.trim() || undefined,
      hexacombSignerName: form.hexacombSignerName.trim(),
      hexacombSignerTitle: form.hexacombSignerTitle.trim(),
      hexacombSignedAt: form.hexacombSignedAt.trim() || undefined,
    };
  }

  async function saveDraft() {
    setContractMsg("");
    setContractPending(true);
    try {
      const res = await fetch(`/api/dashboard/leads/${lead._id}/contract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadFromForm()),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setContractMsg(data.error || "Failed to save draft.");
        return;
      }
      setContractMsg("Draft saved.");
      router.refresh();
    } catch {
      setContractMsg("Failed to save draft.");
    } finally {
      setContractPending(false);
    }
  }

  async function submitForReview() {
    setContractMsg("");
    setContractPending(true);
    try {
      const res = await fetch(
        `/api/dashboard/leads/${lead._id}/contract/send`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payloadFromForm()),
        },
      );
      const data = (await res.json()) as {
        error?: string;
        contractUrl?: string;
      };
      if (!res.ok) {
        setContractMsg(data.error || "Failed to send agreement.");
        return;
      }
      if (data.contractUrl) setContractUrl(data.contractUrl);
      setContractMsg(
        alreadySent
          ? "Agreement re-sent to the client."
          : "Agreement emailed to the client.",
      );
      router.refresh();
    } catch {
      setContractMsg("Failed to send agreement.");
    } finally {
      setContractPending(false);
    }
  }

  async function promoteToClient() {
    setPromoteMsg("");
    setPromotePending(true);
    try {
      const res = await fetch(`/api/dashboard/leads/${lead._id}/client`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        error?: string;
        clientId?: string;
      };
      if (!res.ok) {
        setPromoteMsg(data.error || "Failed to make client.");
        return;
      }
      if (data.clientId) {
        router.push(`/dashboard/clients/${data.clientId}`);
        router.refresh();
        return;
      }
      setPromoteMsg("Client created.");
      router.refresh();
    } catch {
      setPromoteMsg("Failed to make client.");
    } finally {
      setPromotePending(false);
    }
  }

  return (
    <div className="dash-shell">
      <p className="mb-4">
        <Link href="/dashboard">← All leads</Link>
      </p>

      <DashboardNav title={lead.name} subtitle={lead.email} showSectionNav={false} />

      {clientId ? (
        <p className="mb-6">
          <Link href={`/dashboard/clients/${clientId}`}>
            Open client record →
          </Link>
        </p>
      ) : (
        <div className="mb-6">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={promotePending}
            onClick={() => void promoteToClient()}
          >
            {promotePending ? "Creating…" : "Make client"}
          </button>
          {promoteMsg ? (
            <p className="mt-2 text-sm" role="status">
              {promoteMsg}
            </p>
          ) : (
            <p className="dash-muted text-sm mt-2">
              Skip the agreement flow and open a client record now.
            </p>
          )}
        </div>
      )}

      <section className="dash-card mb-8">
        <h2 className="dash-section-title">Lead details</h2>
        <dl className="dash-dl">
          <div>
            <dt>Phone</dt>
            <dd>{lead.phone || "—"}</dd>
          </div>
          <div>
            <dt>Business</dt>
            <dd>{lead.business || "—"}</dd>
          </div>
          <div>
            <dt>Website</dt>
            <dd>{lead.website || "—"}</dd>
          </div>
          <div>
            <dt>Form</dt>
            <dd>{lead.source}</dd>
          </div>
          <div>
            <dt>UTM source</dt>
            <dd>{lead.attribution?.source || "—"}</dd>
          </div>
          <div>
            <dt>UTM medium</dt>
            <dd>{lead.attribution?.medium || "—"}</dd>
          </div>
          <div>
            <dt>UTM campaign</dt>
            <dd>{lead.attribution?.campaign || "—"}</dd>
          </div>
          <div>
            <dt>UTM content</dt>
            <dd>{lead.attribution?.content || "—"}</dd>
          </div>
          <div>
            <dt>UTM term</dt>
            <dd>{lead.attribution?.term || "—"}</dd>
          </div>
          <div>
            <dt>Temperature</dt>
            <dd>{lead.temperature}</dd>
          </div>
          <div>
            <dt>Industry</dt>
            <dd>{lead.industry || "—"}</dd>
          </div>
        </dl>
        {lead.message ? (
          <p className="mt-4 whitespace-pre-wrap">
            <strong>Message:</strong> {lead.message}
          </p>
        ) : null}
        {lead.notes ? (
          <p className="mt-2 whitespace-pre-wrap">
            <strong>Notes:</strong> {lead.notes}
          </p>
        ) : null}
      </section>

      <section className="dash-card mb-8">
        <h2 className="dash-section-title">Status</h2>
        <p className="dash-muted mb-3">
          Current: {LEAD_STATUS_LABELS[status]}
        </p>
        <div className="form-group max-w-xs">
          <label htmlFor="lead-status">Change status</label>
          <select
            id="lead-status"
            value={status}
            disabled={statusPending || statusOptions.length <= 1}
            onChange={(e) => {
              const next = e.target.value as LeadStatus;
              void saveStatus(next);
            }}
          >
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        {statusOptions.length <= 1 ? (
          <p className="dash-muted text-sm mt-2">
            This status is terminal — no further pipeline moves.
          </p>
        ) : null}
        {statusMsg ? (
          <p className="mt-2 text-sm" role="status">
            {statusMsg}
          </p>
        ) : null}
      </section>

      <section className="dash-card mb-8">
        <h2 className="dash-section-title">Website agreement</h2>
        {contract ? (
          <p className="dash-muted mb-4">
            Contract status: {CONTRACT_STATUS_LABELS[contract.status]}
          </p>
        ) : (
          <p className="dash-muted mb-4">No draft yet — fill and save below.</p>
        )}

        <div className="dash-grid">
          <div className="form-group">
            <label htmlFor="clientName">Client name</label>
            <input
              id="clientName"
              value={form.clientName}
              disabled={readOnlyContract || contractPending}
              onChange={(e) =>
                setForm((f) => ({ ...f, clientName: e.target.value }))
              }
            />
          </div>
          <div className="form-group">
            <label htmlFor="maintenanceFeeMonthly">
              Maintenance fee ($/mo)
            </label>
            <input
              id="maintenanceFeeMonthly"
              type="number"
              min={0}
              step="1"
              value={form.maintenanceFeeMonthly}
              disabled={readOnlyContract || contractPending}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  maintenanceFeeMonthly: e.target.value,
                }))
              }
            />
          </div>
          <div className="form-group">
            <label htmlFor="agreementDate">Agreement date (optional)</label>
            <input
              id="agreementDate"
              value={form.agreementDate}
              disabled={readOnlyContract || contractPending}
              onChange={(e) =>
                setForm((f) => ({ ...f, agreementDate: e.target.value }))
              }
              placeholder="e.g. July 12, 2026"
            />
          </div>
          <div className="form-group">
            <label htmlFor="hexacombSignerName">Hexacomb signer name</label>
            <input
              id="hexacombSignerName"
              value={form.hexacombSignerName}
              disabled={readOnlyContract || contractPending}
              onChange={(e) =>
                setForm((f) => ({ ...f, hexacombSignerName: e.target.value }))
              }
            />
          </div>
          <div className="form-group">
            <label htmlFor="hexacombSignerTitle">Hexacomb signer title</label>
            <input
              id="hexacombSignerTitle"
              value={form.hexacombSignerTitle}
              disabled={readOnlyContract || contractPending}
              onChange={(e) =>
                setForm((f) => ({ ...f, hexacombSignerTitle: e.target.value }))
              }
            />
          </div>
          <div className="form-group">
            <label htmlFor="hexacombSignedAt">Hexacomb signed date</label>
            <input
              id="hexacombSignedAt"
              value={form.hexacombSignedAt}
              disabled={readOnlyContract || contractPending}
              onChange={(e) =>
                setForm((f) => ({ ...f, hexacombSignedAt: e.target.value }))
              }
              placeholder="e.g. July 12, 2026"
            />
          </div>
        </div>

        {signed && contract ? (
          <div className="mt-4">
            <p>
              <strong>Client signed:</strong> {contract.clientSignerName} (
              {contract.clientSignerTitle}) on {contract.clientSignedAt}
            </p>
          </div>
        ) : null}

        {contractUrl ? (
          <p className="mt-4">
            Client link:{" "}
            <a href={contractUrl} target="_blank" rel="noreferrer">
              {contractUrl}
            </a>
          </p>
        ) : null}

        {!readOnlyContract ? (
          <div className="dash-actions mt-6">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={contractPending}
              onClick={() => void saveDraft()}
            >
              Save draft
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={contractPending}
              onClick={() => void submitForReview()}
            >
              Submit for review
            </button>
          </div>
        ) : null}

        {canResend ? (
          <div className="dash-actions mt-6">
            <button
              type="button"
              className="btn btn-primary"
              disabled={contractPending}
              onClick={() => void submitForReview()}
            >
              {contractPending ? "Sending…" : "Resend agreement"}
            </button>
            <p className="dash-muted text-sm">
              Use this if the email failed or the client needs another copy.
            </p>
          </div>
        ) : null}

        {contractMsg ? (
          <p className="mt-3 text-sm" role="status">
            {contractMsg}
          </p>
        ) : null}
      </section>
    </div>
  );
}
