// @polsia:user-owned — interactive anonymous monthly budget planner.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import {
  BUDGET_STORAGE_KEY,
  type BudgetDraftErrors,
  calculateRemainingCents,
  createSampleBudgetPlan,
  formatBudgetCents,
  type ImportedIncomeEntry,
  mergeImportedIncomeEntries,
  parseBudgetAmount,
  parseBudgetStorage,
  serializeBudgetPlan,
  sumBudgetEntries,
  validateBudgetDraft,
} from '@/lib/business/budget';
import {
  type BudgetEntry,
  BudgetPlan,
  type BudgetPlan as BudgetPlanType,
} from '@/lib/contracts/budget';
import { type IncomeExpectedInvoice, incomeResponseSchema } from '@/lib/contracts/income';
import { proStatusResponseSchema } from '@/lib/contracts/pro';
import styles from './budget-planner.module.css';

type BudgetKind = 'income' | 'bills';
type Draft = { label: string; amount: string };
type Editing = { kind: BudgetKind; id: string } | null;

const emptyDraft: Draft = { label: '', amount: '' };

function EntryPanel({
  kind,
  entries,
  draft,
  errors,
  editing,
  saving,
  onChange,
  onSubmit,
  onCancel,
  onEdit,
  onRemove,
  sampleMode,
}: {
  kind: BudgetKind;
  entries: BudgetEntry[];
  draft: Draft;
  errors: BudgetDraftErrors;
  editing: Editing;
  saving: boolean;
  onChange: (field: keyof Draft, value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  onEdit: (entry: BudgetEntry) => void;
  onRemove: (entry: BudgetEntry) => void;
  sampleMode: boolean;
}) {
  const isIncome = kind === 'income';
  const prefix = isIncome ? 'income' : 'bill';
  const isEditing = editing?.kind === kind;

  return (
    <section className={styles.panel} aria-labelledby={`${prefix}-heading`}>
      <div className={styles.panelHeader}>
        <div>
          <h2 id={`${prefix}-heading`}>{isIncome ? 'Money in' : 'Expenses'}</h2>
          <p>
            {isIncome
              ? 'Paychecks, projects, and other income.'
              : 'Housing, supplies, and other regular costs.'}
          </p>
        </div>
        <span className={styles.summaryLabel}>
          {entries.length} {entries.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {sampleMode ? (
        <p className={styles.readOnlyNote}>
          Example values are editable here. Changes stay in this example and do not change your
          saved budget.
        </p>
      ) : null}
      <form
        className={styles.entryForm}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        noValidate
      >
        <div className={styles.field}>
          <label htmlFor={`${prefix}-label`}>{isIncome ? 'Income label' : 'Expense label'}</label>
          <input
            id={`${prefix}-label`}
            value={draft.label}
            onChange={(event) => onChange('label', event.target.value)}
            aria-invalid={Boolean(errors.label)}
            aria-describedby={errors.label ? `${prefix}-label-error` : undefined}
            placeholder={isIncome ? 'Client project' : 'Rent or mortgage'}
            disabled={saving}
          />
          {errors.label ? (
            <p id={`${prefix}-label-error`} className={styles.error}>
              {errors.label}
            </p>
          ) : null}
        </div>
        <div className={styles.field}>
          <label htmlFor={`${prefix}-amount`}>Amount</label>
          <input
            id={`${prefix}-amount`}
            inputMode="decimal"
            value={draft.amount}
            onChange={(event) => onChange('amount', event.target.value)}
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={errors.amount ? `${prefix}-amount-error` : undefined}
            placeholder="0.00"
            disabled={saving}
          />
          {errors.amount ? (
            <p id={`${prefix}-amount-error`} className={styles.error}>
              {errors.amount}
            </p>
          ) : null}
        </div>
        <div className={styles.formAction}>
          <button type="submit" className={styles.action} disabled={saving}>
            {isEditing ? 'Save change' : `Add ${isIncome ? 'income' : 'expense'}`}
          </button>
          {isEditing ? (
            <button type="button" className={styles.cancel} onClick={onCancel} disabled={saving}>
              Cancel
            </button>
          ) : null}
        </div>
      </form>

      {entries.length === 0 ? (
        <p className={styles.empty}>
          Nothing here yet. Add your first {isIncome ? 'income item' : 'bill'} above.
        </p>
      ) : (
        <ul className={styles.entryList} aria-label={isIncome ? 'Income entries' : 'Bill entries'}>
          {entries.map((entry) => (
            <li
              key={entry.id}
              className={`${styles.entryRow} ${sampleMode ? styles.sampleEntryRow : ''}`}
            >
              <span className={styles.entryLabel}>{entry.label}</span>
              <span className={styles.entryAmount}>{formatBudgetCents(entry.amountCents)}</span>
              <button
                type="button"
                className={styles.rowButton}
                onClick={() => onEdit(entry)}
                disabled={saving}
              >
                Edit
              </button>
              <button
                type="button"
                className={styles.remove}
                onClick={() => onRemove(entry)}
                aria-label={`Remove ${entry.label}`}
                disabled={saving}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className={styles.helper}>Amounts are in U.S. dollars.</p>
    </section>
  );
}

export function BudgetPlanner() {
  const { data: session, isPending: sessionPending } = useSession();
  const signedIn = Boolean(session?.user);
  const [plan, setPlan] = useState<BudgetPlanType | null>(null);
  const [expectedUnpaid, setExpectedUnpaid] = useState<IncomeExpectedInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const savingRef = useRef(false);
  const personalPlanRef = useRef<BudgetPlanType | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [drafts, setDrafts] = useState<Record<BudgetKind, Draft>>({
    income: { ...emptyDraft },
    bills: { ...emptyDraft },
  });
  const [draftErrors, setDraftErrors] = useState<Record<BudgetKind, BudgetDraftErrors>>({
    income: {},
    bills: {},
  });

  const loadIncomeProjection = useCallback(async (): Promise<ImportedIncomeEntry[] | null> => {
    setExpectedUnpaid([]);
    if (!signedIn) return null;
    try {
      const access = await apiFetch('/api/pro/status', { schema: proStatusResponseSchema });
      if (!access.active) return null;
      const income = await apiFetch('/api/income', { schema: incomeResponseSchema });
      setExpectedUnpaid(income.expectedUnpaidInvoices);
      return income.paidInvoices.map((entry) => ({
        invoiceId: entry.invoiceId,
        label: `${entry.invoiceNumber} · ${entry.clientName}`,
        amountCents: entry.amountCents,
      }));
    } catch {
      // Income is an optional Pro enhancement; the free planner stays usable when it is unavailable.
      return null;
    }
  }, [signedIn]);

  const applyIncomeProjection = useCallback(
    async (basePlan: BudgetPlanType): Promise<BudgetPlanType> => {
      const projection = await loadIncomeProjection();
      if (!projection) return basePlan;
      const merged = mergeImportedIncomeEntries(basePlan, projection);
      if (serializeBudgetPlan(merged) === serializeBudgetPlan(basePlan)) return merged;
      try {
        return await apiFetch('/api/budget', {
          method: 'PUT',
          body: serializeBudgetPlan(merged),
          schema: BudgetPlan,
        });
      } catch {
        return merged;
      }
    },
    [loadIncomeProjection],
  );

  const setPersonalPlan = useCallback((nextPlan: BudgetPlanType) => {
    personalPlanRef.current = nextPlan;
    setPlan(nextPlan);
    setIsSample(false);
  }, []);

  const loadPlan = useCallback(async () => {
    if (sessionPending) return;
    setLoading(true);
    setLoadError(null);
    setSaveError(null);

    let storedPlan: BudgetPlanType | null = null;
    let storage: Storage | null = null;
    try {
      storage = window.localStorage;
      storedPlan = parseBudgetStorage(storage.getItem(BUDGET_STORAGE_KEY));
    } catch {
      toast.error('Browser storage is unavailable. Your budget will remain on this device only.');
    }

    try {
      const serverPlan = await apiFetch('/api/budget', { schema: BudgetPlan });
      const serverIsEmpty = serverPlan.income.length === 0 && serverPlan.bills.length === 0;

      if (
        serverIsEmpty &&
        storedPlan &&
        (storedPlan.income.length > 0 || storedPlan.bills.length > 0)
      ) {
        try {
          const migratedPlan = await apiFetch('/api/budget', {
            method: 'PUT',
            body: serializeBudgetPlan(storedPlan),
            schema: BudgetPlan,
          });
          const projectedPlan = await applyIncomeProjection(migratedPlan);
          setPersonalPlan(projectedPlan);
          if (storage) {
            try {
              storage.setItem(BUDGET_STORAGE_KEY, serializeBudgetPlan(projectedPlan));
            } catch {
              toast.error(
                'Your budget migrated, but browser storage is unavailable for future saves.',
              );
            }
          }
          return;
        } catch {
          setPersonalPlan(storedPlan);
          setLoadError(
            'We could not migrate your browser copy yet. You are seeing the saved copy on this device.',
          );
          toast.error('Your budget is available on this device, but server saving is unavailable.');
          return;
        }
      }

      const projectedPlan = await applyIncomeProjection(serverPlan);
      setPersonalPlan(projectedPlan);
      if (storage) {
        try {
          storage.setItem(BUDGET_STORAGE_KEY, serializeBudgetPlan(projectedPlan));
        } catch {
          toast.error('Your budget loaded, but browser storage is unavailable for future saves.');
        }
      }
    } catch {
      const emptyPlan = BudgetPlan.parse({ income: [], bills: [] });
      if (storedPlan) {
        const projectedPlan = await applyIncomeProjection(storedPlan);
        setPersonalPlan(projectedPlan);
        setLoadError(
          'We could not reach the budget service. You are seeing the saved copy on this device.',
        );
        toast.error('Your budget is available on this device, but server saving is unavailable.');
      } else {
        setPersonalPlan(emptyPlan);
        setLoadError('We could not load your budget. Try again before adding or changing entries.');
        toast.error('Could not load your budget.');
      }
    } finally {
      setLoading(false);
    }
  }, [applyIncomeProjection, sessionPending, setPersonalPlan]);

  useEffect(() => {
    if (!sessionPending) void loadPlan();
  }, [loadPlan, sessionPending]);

  const savePlan = async (nextPlan: BudgetPlanType, message: string): Promise<boolean> => {
    if (savingRef.current || isSample) return false;
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const savedPlan = await apiFetch('/api/budget', {
        method: 'PUT',
        headers: { 'x-paidquick-budget-action': 'explicit-save' },
        body: serializeBudgetPlan(nextPlan),
        schema: BudgetPlan,
      });
      personalPlanRef.current = savedPlan;
      setPlan(savedPlan);
      setLoadError(null);
      try {
        window.localStorage.setItem(BUDGET_STORAGE_KEY, serializeBudgetPlan(savedPlan));
      } catch {
        toast('Saved to the server, but browser storage is unavailable for a local copy.');
      }
      toast.success(message);
      return true;
    } catch {
      const errorMessage = 'Could not save your budget. Your last saved plan is still here.';
      setSaveError(errorMessage);
      toast.error(errorMessage);
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const updateDraft = (kind: BudgetKind, field: keyof Draft, value: string) => {
    setDrafts((current) => ({ ...current, [kind]: { ...current[kind], [field]: value } }));
    setDraftErrors((current) => ({ ...current, [kind]: { ...current[kind], [field]: undefined } }));
  };

  const submitEntry = async (kind: BudgetKind) => {
    if (!plan) return;
    const draft = drafts[kind];
    const errors = validateBudgetDraft(draft.label, draft.amount);
    setDraftErrors((current) => ({ ...current, [kind]: errors }));
    if (Object.keys(errors).length > 0) return;

    const amountCents = parseBudgetAmount(draft.amount);
    if (amountCents === null) return;
    const entry: BudgetEntry = {
      id: editing?.kind === kind ? editing.id : crypto.randomUUID(),
      label: draft.label.trim(),
      amountCents,
    };
    const entries =
      editing?.kind === kind
        ? plan[kind].map((item) => (item.id === editing.id ? entry : item))
        : [...plan[kind], entry];
    const nextPlan = { ...plan, [kind]: entries };
    if (isSample) {
      setPlan(nextPlan);
      setDrafts((current) => ({ ...current, [kind]: { ...emptyDraft } }));
      setDraftErrors((current) => ({ ...current, [kind]: {} }));
      if (editing?.kind === kind) setEditing(null);
      return;
    }
    const saved = await savePlan(
      nextPlan,
      editing?.kind === kind ? 'Budget item updated' : 'Budget item added',
    );
    if (saved) {
      setDrafts((current) => ({ ...current, [kind]: { ...emptyDraft } }));
      setDraftErrors((current) => ({ ...current, [kind]: {} }));
      if (editing?.kind === kind) setEditing(null);
    }
  };

  const editEntry = (kind: BudgetKind, entry: BudgetEntry) => {
    setEditing({ kind, id: entry.id });
    setDrafts((current) => ({
      ...current,
      [kind]: { label: entry.label, amount: (entry.amountCents / 100).toFixed(2) },
    }));
    setDraftErrors((current) => ({ ...current, [kind]: {} }));
  };

  const removeEntry = async (kind: BudgetKind, entry: BudgetEntry) => {
    if (!plan) return;
    const nextPlan = { ...plan, [kind]: plan[kind].filter((item) => item.id !== entry.id) };
    if (isSample) {
      setPlan(nextPlan);
      if (editing?.kind === kind && editing.id === entry.id) {
        setEditing(null);
        setDrafts((current) => ({ ...current, [kind]: { ...emptyDraft } }));
      }
      return;
    }
    const saved = await savePlan(nextPlan, 'Budget item removed');
    if (saved && editing?.kind === kind && editing.id === entry.id) {
      setEditing(null);
      setDrafts((current) => ({ ...current, [kind]: { ...emptyDraft } }));
    }
  };

  const loadExampleBudget = () => {
    if (!plan) return;
    if (!isSample) personalPlanRef.current = plan;
    setPlan(createSampleBudgetPlan());
    setIsSample(true);
    setEditing(null);
    setDrafts({ income: { ...emptyDraft }, bills: { ...emptyDraft } });
    setDraftErrors({ income: {}, bills: {} });
    setSaveError(null);
  };

  const startOwnBudget = () => {
    const ownPlan = personalPlanRef.current ?? BudgetPlan.parse({ income: [], bills: [] });
    setPlan(ownPlan);
    setIsSample(false);
    setEditing(null);
    setDrafts({ income: { ...emptyDraft }, bills: { ...emptyDraft } });
    setDraftErrors({ income: {}, bills: {} });
    setSaveError(null);
    toast.success('Your budget is ready to edit.');
  };

  if (loading)
    return (
      <div className={styles.planner}>
        <p className={styles.status}>Loading your budget…</p>
      </div>
    );
  if (!plan) return null;

  const incomeTotal = sumBudgetEntries(plan.income);
  const billsTotal = sumBudgetEntries(plan.bills);
  const remaining = calculateRemainingCents(plan);

  return (
    <div className={styles.planner}>
      {loadError || saveError ? (
        <div className={styles.statusError} role="alert">
          {loadError ?? saveError}
          {loadError ? (
            <button
              type="button"
              className={styles.retry}
              onClick={() => void loadPlan()}
              disabled={saving}
            >
              Retry
            </button>
          ) : null}
        </div>
      ) : null}
      {isSample ? (
        <section className={styles.sampleState} aria-labelledby="sample-budget-heading">
          <div>
            <p className={styles.sampleEyebrow}>Example planner</p>
            <h2 id="sample-budget-heading">Sample monthly budget, example only.</h2>
            <p>
              This is a simple cash budget before taxes and savings. Your saved budget is unchanged.
            </p>
          </div>
          <button type="button" className={styles.startOwnButton} onClick={startOwnBudget}>
            Start my own budget.
          </button>
        </section>
      ) : (
        <section className={styles.examplePrompt} aria-labelledby="example-budget-heading">
          <div>
            <p className={styles.sampleEyebrow}>New here?</p>
            <h2 id="example-budget-heading">See a filled-in month</h2>
            <p>
              Load a marked example to see how the planner works. It never replaces your saved
              entries.
            </p>
          </div>
          <button
            type="button"
            className={styles.exampleButton}
            onClick={loadExampleBudget}
            disabled={saving}
          >
            Load example budget
          </button>
        </section>
      )}
      <section className={styles.summary} aria-label="Monthly budget summary">
        <div className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Money in</p>
          <p className={styles.summaryValue}>{formatBudgetCents(incomeTotal)}</p>
        </div>
        <div className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Total expenses</p>
          <p className={styles.summaryValue}>{formatBudgetCents(billsTotal)}</p>
        </div>
        <div
          className={`${styles.summaryCard} ${remaining < 0 ? styles.summaryNegative : styles.summaryPositive}`}
        >
          <p className={styles.summaryLabel}>Planned money remaining</p>
          <p className={styles.summaryValue}>{formatBudgetCents(remaining)}</p>
        </div>
      </section>
      {expectedUnpaid.length > 0 ? (
        <section className={styles.expected} aria-labelledby="expected-income-heading">
          <div>
            <h2 id="expected-income-heading">Expected unpaid invoices</h2>
            <p>
              These amounts are kept separate and are not included in Money in or Left this month.
            </p>
          </div>
          <ul className={styles.expectedList}>
            {expectedUnpaid.map((entry) => (
              <li key={entry.invoiceId}>
                <span>
                  {entry.invoiceNumber} · {entry.clientName}
                </span>
                <strong>{formatBudgetCents(entry.amountCents)}</strong>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className={styles.panels}>
        <EntryPanel
          kind="income"
          entries={plan.income}
          draft={drafts.income}
          errors={draftErrors.income}
          editing={editing}
          saving={saving}
          onChange={(field, value) => updateDraft('income', field, value)}
          onSubmit={() => submitEntry('income')}
          onCancel={() => {
            setEditing(null);
            setDrafts((current) => ({ ...current, income: { ...emptyDraft } }));
            setDraftErrors((current) => ({ ...current, income: {} }));
          }}
          onEdit={(entry) => editEntry('income', entry)}
          onRemove={(entry) => removeEntry('income', entry)}
          sampleMode={isSample}
        />
        <EntryPanel
          kind="bills"
          entries={plan.bills}
          draft={drafts.bills}
          errors={draftErrors.bills}
          editing={editing}
          saving={saving}
          onChange={(field, value) => updateDraft('bills', field, value)}
          onSubmit={() => submitEntry('bills')}
          onCancel={() => {
            setEditing(null);
            setDrafts((current) => ({ ...current, bills: { ...emptyDraft } }));
            setDraftErrors((current) => ({ ...current, bills: {} }));
          }}
          onEdit={(entry) => editEntry('bills', entry)}
          onRemove={(entry) => removeEntry('bills', entry)}
          sampleMode={isSample}
        />
      </div>
    </div>
  );
}
