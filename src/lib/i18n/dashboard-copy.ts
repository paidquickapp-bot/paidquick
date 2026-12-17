// @polsia:user-owned — PaidQuick Pro dashboard copy (English / Spanish).
//
// Same pattern as ui-copy.ts: `DASHBOARD_COPY[language].section.key`. The Spanish object is
// typed as `DashboardCopy`, so TypeScript rejects a missing or extra key, and
// tests/unit/dashboard-copy.test.ts checks key parity at runtime. Spanish is natural US-Latino
// Spanish in the "tú" form; estimates are always "cotización" (never "estimado"). Brand names
// (PaidQuick, PaidQuick Pro, Venmo, Cash App, PayPal, Zelle) are never translated.

import {
  PRO_MONTHLY_PRICE_USD,
  PRO_TRIAL_PERIOD_DAYS,
  PRO_YEARLY_PRICE_USD,
  PRO_YEARLY_SAVINGS_PERCENT,
} from '@/lib/business/pro';
import type { UiLanguage } from '@/lib/i18n/ui-language';

const MONTHLY = `$${PRO_MONTHLY_PRICE_USD}`;
const YEARLY = `$${PRO_YEARLY_PRICE_USD}`;
const TRIAL_DAYS = PRO_TRIAL_PERIOD_DAYS;
const SAVE = PRO_YEARLY_SAVINGS_PERCENT;

type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : { [K in keyof T]: Widen<T[K]> };

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

const en = {
  common: {
    tryAgain: 'Try again',
    cancel: 'Cancel',
    close: 'Close',
    saving: 'Saving…',
    sending: 'Sending…',
    recipient: 'Recipient',
    howTo: 'Click here to see how',
    verifyEmailBeforeSending: 'Verify your email address before sending to a client.',
    genericError: 'Something went wrong. Please try again.',
  },
  shell: {
    loading: 'Loading dashboard...',
    sessionErrorTitle: 'We couldn’t check your sign-in',
    sessionErrorBody: 'Your dashboard is still here. We’ll retry the session lookup automatically.',
    checkingAgain: 'Checking again…',
    retrySession: 'Retry session lookup',
    sessionErrorSr: 'Session lookup returned an error.',
    redirecting: 'Redirecting to sign in...',
    administration: 'Administration',
    openAdministration: 'Open administration',
    signOut: 'Sign out',
    signOutFailed: 'Could not sign out. Please try again.',
    yourWorkspace: 'Your workspace',
    account: 'Account',
    adminAccess: 'Admin access',
    statusUnavailable: 'Account status unavailable',
    checkingAccount: 'Checking account…',
    planPro: 'Pro',
    planFree: 'Free',
    trialDaysLeft: (days: number) => `Free trial · ${days} ${plural(days, 'day', 'days')} left`,
  },
  nav: {
    label: 'Dashboard',
    overview: 'Overview',
    payments: 'Payments',
    income: 'Income & tax',
    retainers: 'Retainers',
    estimates: 'Estimates',
    refer: 'Refer & Earn',
    settings: 'Settings',
  },
  home: {
    checkingAccess: 'Checking your Pro access…',
    loadErrorTitle: 'We could not load your workspace',
    loadErrorBody: 'Your account is still protected. Try the access check again in a moment.',
    accessNeeded: 'Pro access needed',
    lockedTitle: 'Your private workspace is ready when you are.',
    pausedBody: 'Pro access is paused. Your account data is saved, and Free features keep working.',
    lockedBody:
      'Your invoice numbering and default notes apply to the invoices you save. Pay buttons, reminders, deposits and the rest of this workspace come with Pro.',
    pricingLine: `Pro: ${MONTHLY}/month, or ${YEARLY}/year paid once (save ${SAVE}%).`,
    remindersPaused: (count: number) =>
      `${count} reminders paused, pick a plan to keep them going.`,
    choosePlan: `Choose your plan · from ${MONTHLY}/month`,
    startTrial: `Start ${TRIAL_DAYS}-day free trial · no card needed`,
    seePro: 'See PaidQuick Pro',
    freeInvoicesLink: 'Your invoices and who still owes you',
    badgeOwner: 'Owner access is active',
    badgeQa: 'QA Pro access is active',
    badgePro: 'Pro access is active',
    heroTitle: 'Your PaidQuick Pro workspace',
    heroBody:
      'Save the payment destinations you own, place them on new hosted invoices and emails, and confirm client reports after checking your provider.',
    planOwner: 'Owner access',
    planQa: 'QA Pro access',
    planTrial: 'Free trial',
    planYear: 'Pro year (prepaid)',
    planSubscription: 'Pro subscription',
    ownerBody:
      'You own this PaidQuick site, so every Pro feature is on. No Stripe purchase is attached.',
    qaBody: 'Test access is active for this QA business. No Stripe purchase is attached.',
    prepaidRunsThrough: (date: string) =>
      `Your prepaid Pro year runs through ${date} after your trial ends.`,
    buyAnotherYear: `Buy another year — ${YEARLY}`,
    renewsNote:
      'Renews automatically unless you cancel. Manage billing or cancel in the hosted portal.',
    trialKicker: `Your ${TRIAL_DAYS}-day free trial · no card needed`,
    trialProgress: (sendsLeft: number, daysLeft: number) =>
      `${sendsLeft} of 10 client emails left · ${daysLeft} ${plural(daysLeft, 'day', 'days')} left`,
    trialEnded: 'Your trial has ended',
    sendCap:
      "You've used your 10 trial client emails. Pick a plan to keep sending. You can still resend anything you already sent.",
    choosePlanAfterTrial: 'Choose a plan after your trial ends.',
    seePlanChoices: 'See plan choices',
    checklistPaymentApp: 'Add payment app',
    checklistClient: 'Add client',
    checklistEstimate: 'Send first estimate',
    startKicker: 'A clear first step',
    startTitle: 'Pick up where your work begins',
    invoiceTitle: 'Start with an invoice',
    invoiceDescription: 'Create, download, or email a polished invoice to your next client.',
    invoiceNote: 'Pro members can send the finished invoice by email from the editor.',
    invoiceCta: 'Open invoice',
    budgetTitle: 'Plan your month',
    budgetDescription: 'See what is coming in, going out, and what is left.',
    budgetNote: 'Your plan stays in this browser.',
    budgetCta: 'Open budget',
    incomeTitle: 'Income and tax',
    incomeDescription:
      'See paid cash, outstanding invoices, and a personal tax set-aside estimate.',
    incomeNote: 'Set the percentage you want to reserve from paid income.',
    incomeCta: 'Open income',
    paymentsTitle: 'Get paid online',
    paymentsDescription:
      'Send a hosted invoice with your own provider links or instructions, then confirm client payment reports.',
    paymentsNote: 'Track pending, partial, and paid invoice activity.',
    paymentsCta: 'Open payments',
    retainersTitle: 'Schedule repeat work',
    retainersDescription:
      'Send recurring retainer invoices on your weekly, monthly, or custom cadence.',
    retainersNote: 'Clients pay manually through your saved Pay Now choices.',
    retainersCta: 'Open retainers',
    estimatesTitle: 'Send estimates',
    estimatesDescription:
      'Get client approval online, collect an optional deposit, then turn the accepted estimate into an invoice.',
    estimatesNote: 'Keep the next step clear for you and your client.',
    estimatesCta: 'Open estimates',
    settingsKicker: 'Business details',
    settingsTitle: 'Workspace settings',
    settingsBody:
      'Keep your invoice identity, payment choices, defaults, services, and saved clients ready for the next job.',
    languageHeading: 'Dashboard language',
    languageBody:
      'Choose the language for your PaidQuick dashboard. Your clients’ documents keep their own language.',
    /** Mirrors getProStatusDisclosure() in lib/business/pro.ts; `periodEnd` is pre-formatted. */
    statusDisclosure: (status: string, periodEnd: string) => {
      if (status === 'trialing')
        return periodEnd ? `Trial ends ${periodEnd}.` : 'Your free trial is active.';
      if (status === 'active')
        return periodEnd ? `Next renewal ${periodEnd}.` : 'Your Pro subscription is active.';
      if (status === 'one_time')
        return periodEnd
          ? `Your prepaid Pro year ends ${periodEnd}. It does not renew automatically.`
          : 'Your prepaid Pro year does not renew automatically.';
      if (status === 'holiday_ended')
        return periodEnd
          ? `Your prepaid Pro year ended ${periodEnd}. Your account data is saved.`
          : 'Your prepaid Pro year ended. Your account data is saved.';
      return 'Your Pro subscription is active.';
    },
  },
  payments: {
    kicker: 'PaidQuick',
    title: 'Money owed',
    intro:
      'Keep an eye on outstanding invoices, follow up on overdue balances, and confirm client payment reports from one place.',
    checkingAccess: 'Checking Pro access…',
    unavailableTitle: 'Payments workspace unavailable',
    unavailableBody: 'We could not check Pro access right now.',
    lockedTitle: 'Pay Now is a Pro feature',
    lockedBody:
      'Save your own provider links or instructions, add them to new hosted invoices and emails, and let clients report payments for your confirmation.',
    startTrial: `Start My ${TRIAL_DAYS}-Day Free Trial`,
    /** Free account (option 1, Dec 2026): saved invoices, who still owes you, Mark paid, plain link. */
    free: {
      title: 'Your invoices',
      body: 'Free account: every invoice you save is listed here with who still owes you. Tap Mark invoice paid when the money arrives, and share a plain link to any invoice from your own phone.',
      proLine:
        'Pro adds Pay buttons, a QR code, emails from PaidQuick, “I’ve paid” reports, deposits, partial payments and automatic reminders.',
      seePro: 'See PaidQuick Pro',
      newInvoice: 'Make an invoice',
      empty: 'No saved invoices yet. Make an invoice while signed in and tap Save invoice.',
      shareLink: 'Share link',
      linkError: 'The link could not be created. Try again.',
      downloadPdf: 'PDF',
      linkNote:
        'Your client sees the invoice and the payment details in your notes. Pay buttons are part of Pro.',
    },
    activityTitle: 'Invoice payment activity',
    activityDescription:
      'Legacy payment activity plus client-reported provider payments. Reported payments remain pending until you confirm them.',
    loading: 'Loading payments…',
    loadError: 'We could not load payment activity.',
    empty:
      'No hosted invoice payments yet. Payments will appear here after a client starts checkout.',
    columnInvoice: 'Invoice',
    columnClient: 'Client',
    columnAmount: 'Amount',
    columnStatus: 'Status',
    statusConfirmed: 'Payment Confirmed',
    statusReported: 'Payment Reported · Awaiting Verification',
    statusRejected: 'Payment Rejected',
    statusProcessing: 'Processing',
    statusFailed: 'Failed',
  },
  invoices: {
    summaryLabel: 'Money owed summary',
    totalOutstanding: 'Total outstanding',
    totalOverdue: 'Total overdue',
    paidThisMonth: 'Paid this month',
    title: 'Invoices',
    description:
      'Your outstanding balances are ordered by the oldest overdue invoice first. Track delivery, client views, freelancer-recorded payments, payment reports, and confirmed settlement here.',
    loading: 'Loading hosted invoices…',
    loadError: 'We could not load hosted invoices.',
    empty: 'No hosted invoices yet. Email an invoice from the Pro workspace to start tracking it.',
    columnInvoice: 'Invoice',
    columnStatus: 'Status',
    columnDue: 'Due',
    columnProgress: 'Progress',
    columnActions: 'Actions',
    remainingLabel: 'Remaining',
    dueUnavailable: 'Due date unavailable',
    overdueDays: (days: number) => `${days} ${plural(days, 'day', 'days')} overdue`,
    paidOf: (paid: string, total: string) => `${paid} of ${total}`,
    paidOfTotal: (paid: string, total: string) => `${paid} paid of ${total}`,
    remaining: (amount: string) => `${amount} remaining`,
    depositRequested: (amount: string) => `Deposit requested: ${amount}`,
    partialRequested: (amount: string) => `Partial payment requested: ${amount}`,
    reportedAwaiting: (amount: string) => `${amount} reported · Awaiting Verification`,
    includesLateFee: (amount: string) => `Includes ${amount} late fee`,
    paidOutside:
      'Payment recorded outside PaidQuick. PaidQuick does not process, hold, or verify funds.',
    repeatInvoice: 'Repeat invoice',
    repeatInvoiceAria: (number: string) => `Repeat invoice ${number} with today's date`,
    repeatInvoiceTitle: "Same as last time: a new invoice with today's date, ready to send",
    textReminder: 'Text reminder',
    textReminderAria: (number: string) => `Text a payment reminder for invoice ${number}`,
    openLink: 'Open link',
    statusDraft: 'Draft',
    statusSent: 'Sent',
    statusViewed: 'Viewed',
    statusPartial: 'Partially paid',
    statusPaymentReported: 'Payment Reported',
    statusPaid: 'Paid',
    statusOverdue: 'Overdue',
  },
  estimatesPanel: {
    title: 'Saved estimates',
    description:
      'Private estimate drafts stay separate from hosted invoices. Reopen a draft to keep editing it in the invoice editor.',
    create: 'Create estimate',
    loading: 'Loading saved estimates…',
    unavailable: 'Saved estimates are unavailable right now. Check your sign-in and Pro access.',
    empty:
      'No saved estimates yet. Create one from the invoice editor when you need a private estimate draft.',
    estimateNumber: (number: string) => `Estimate ${number}`,
    reopenDraft: 'Reopen draft',
    viewEstimate: 'View estimate',
  },
  estimateStatus: {
    draft: 'Draft',
    sent: 'Sent',
    accepted: 'Accepted',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
    converted: 'Converted',
  },
  sendInvoice: {
    trigger: 'Send invoice',
    title: (number: string) => `Send invoice ${number}`,
    description:
      'Review the current recipient. The invoice becomes Sent after the email is delivered.',
    loadingRecipient: 'Loading recipient…',
    fromSavedClient: 'Current email on the saved client record',
    fromInvoice: 'Email saved with this invoice',
    confirmRecipient: 'I confirm this is the right recipient for this invoice.',
    sent: (number: string) => `Invoice ${number} sent`,
    failed: 'We could not send this invoice. Please try again.',
    confirmAndSend: 'Confirm and send',
  },
  manualPayment: {
    methodCash: 'Cash',
    methodCheck: 'Check',
    methodZelle: 'Zelle',
    methodVenmo: 'Venmo',
    methodCashApp: 'Cash App',
    methodPaypal: 'PayPal',
    methodOther: 'Other',
    markPaid: 'Mark invoice paid',
    recordPayment: 'Record payment',
    recordExternal: 'Record external payment',
    fullDescription: (number: string) =>
      `Record the full outstanding balance for ${number}. The amount is recalculated securely when you submit.`,
    partialDescription: (number: string) =>
      `Record a payment received for ${number}. The balance is recalculated securely when you submit.`,
    disclaimer: 'PaidQuick does not process, hold, or verify these funds.',
    invoiceTotal: 'Invoice total',
    outstandingBalance: 'Outstanding balance',
    paymentMethod: 'Payment method',
    notSelected: 'Not selected',
    amountRecorded: 'Amount being recorded',
    remainingAfter: 'Estimated remaining balance',
    fullBalance: (currency: string) => `Full outstanding balance (${currency})`,
    serverNote:
      'The server records the current balance, so a stale browser amount cannot overstate this payment.',
    amount: (currency: string) => `Amount (${currency})`,
    chooseMethod: 'Choose a method',
    note: 'Note (optional)',
    notePlaceholder: 'Check number or transfer reference',
    confirmCheckbox:
      'I confirm this payment was made outside PaidQuick. PaidQuick does not process, hold, or verify these funds.',
    confirmFirst: 'Confirm that this external payment should be recorded before continuing.',
    enterAmount: 'Enter an amount such as 0.50.',
    chooseMethodError: 'Choose an offline payment method.',
    alreadyPaid: 'This invoice was already paid.',
    recorded: (amount: string) => `Recorded ${amount} as paid outside PaidQuick.`,
    failed: 'We could not record this payment. Please try again.',
    notRecorded: 'Payment was not recorded.',
    confirmMarkPaid: 'Confirm and mark paid',
    confirmRecord: 'Confirm and record payment',
  },
  paymentReport: {
    confirm: 'Confirm payment',
    reject: 'Reject',
    markedPaid: 'Invoice marked paid',
    confirmed: 'Payment report confirmed',
    rejected: 'Payment report rejected',
    confirmFailed: 'Could not confirm this payment report',
    rejectFailed: 'Could not reject this payment report',
    note: 'Confirm only after checking the payment outside PaidQuick. Reports do not verify or hold funds.',
  },
  reminders: {
    trigger: 'Reminders',
    title: 'Invoice reminders',
    description: (clientName: string, invoiceNumber: string) =>
      `Choose when PaidQuick follows up with ${clientName} about ${invoiceNumber}.`,
    paidNote:
      'This invoice is paid, so future reminders are stopped automatically. Historical delivery details remain available here.',
    optedOut: (date: string) => `The customer opted out of automatic reminders on ${date}.`,
    loading: 'Loading reminder settings…',
    oneTimeTitle: 'Send a one-time reminder',
    oneTimeBody: 'The recipient, amount, and hosted payment link are refreshed before each send.',
    snapshotDiffers: (email: string) =>
      `This older invoice stored ${email}. The reminder will use the current saved client email shown above.`,
    snapshotOnly:
      'No matching saved client was found. This older invoice will use its saved recipient snapshot.',
    currentBalance: 'Current remaining balance',
    secureLink: 'Secure hosted payment link',
    loadingPreview: 'Loading the current recipient and balance…',
    sendingReminder: 'Sending reminder…',
    coolingDown: 'Reminder cooling down',
    sendTo: (recipient: string) => `Send reminder to ${recipient}`,
    send: 'Send reminder',
    cooldownNote: (time: string) =>
      `A recent attempt is protected by a server cooldown. Try again after ${time}.`,
    manualHistory: 'Manual reminder history',
    acceptedFor: 'Accepted for delivery to',
    failedFor: 'Failed for',
    attemptedFor: 'Attempted for',
    timingBefore3: '3 days before the due date',
    timingBefore3Help: 'A gentle heads-up before payment is due.',
    timingDue: 'On the due date',
    timingDueHelp: 'A reminder on the invoice due date.',
    timingOverdue3: '3 days overdue',
    timingOverdue3Help: 'A follow-up after the invoice passes its due date.',
    timingOverdue7: '7 days overdue',
    timingOverdue7Help: 'A second follow-up for an outstanding balance.',
    timingOverdue14: '14 days overdue',
    timingOverdue14Help: 'A final scheduled follow-up for the current reminder series.',
    kindBefore3: '3 days before due date',
    autoHistory: 'Automatic reminder history',
    noAutoHistory: 'No scheduled reminders have been sent for this invoice yet.',
    subject: 'Shared subject',
    message: 'Shared message',
    placeholders: (list: string) => `Supported placeholders: ${list}`,
    resume: 'Resume reminders',
    pauseAll: 'Pause all reminders',
    save: 'Save settings',
    signInRequired: 'Sign in to manage invoice reminders.',
    proRequired: 'Active PaidQuick Pro access is required.',
    loadFailed: 'We could not load reminder settings.',
    previewFailed: 'We could not load the current recipient and balance.',
    saveFailed: 'We could not save these settings.',
    acceptedNotice: (recipient: string, time: string) =>
      `Reminder accepted for delivery to ${recipient} at ${time}.`,
    acceptedToast: (recipient: string) => `Reminder accepted for ${recipient}`,
    emailChanged: 'The saved email changed. Review the updated recipient before trying again.',
    requestFailed: 'The reminder request failed. Check reminder history before retrying.',
    sendFailedToast: 'Could not send the invoice reminder.',
    savedToast: 'Reminder settings saved.',
    saveFailedToast: 'Could not save reminder settings.',
  },
  estimates: {
    numberLoadFailed: 'Unable to load the next estimate number. Try New estimate to retry.',
    numberLoading: 'Loading the next estimate number. Try again shortly.',
    depositTooHigh: 'Deposit cannot be greater than the estimate total.',
    savedToast: 'Estimate saved',
    sentToast: 'Secure estimate link sent',
    emailChanged: 'The saved email changed. Review the updated recipient before sending.',
    convertedToast: 'Estimate converted into an invoice',
    loading: 'Loading estimates…',
    unavailableTitle: 'Estimates are unavailable',
    checkPro: 'Check Pro access',
    badge: 'Pro estimates',
    heroTitle: 'Get a clear yes before the invoice.',
    heroBody:
      'Build a polished estimate, send a secure review link, and track the client’s decision before any invoice work begins.',
    newEstimate: 'New estimate',
    listTitle: 'Your estimates',
    listBody: 'Drafts stay private until you send them.',
    emptyTitle: 'No estimates yet',
    emptyBody: 'Create your first estimate and send a client a secure approval link.',
    editTitle: (number: string) => `Edit ${number}`,
    createTitle: 'Create an estimate',
    lockedDescription:
      'This estimate is locked after sending. Use the secure link or convert it below.',
    draftDescription: 'Your draft is saved to your private Pro workspace when you save it.',
    loadingDraft: 'Loading draft…',
    confirmTitle: 'Confirm estimate recipient',
    confirmBody: 'The estimate approval link will be sent to the address shown here.',
    snapshotNote:
      'This older estimate uses the recipient email saved on the document. Update the saved client before sending if that snapshot is out of date.',
    send: 'Send estimate',
    depositSuffix: (amount: string) => ` · ${amount} deposit`,
    depositConfirmed: (amount: string) => `Deposit confirmed: ${amount}`,
    depositReported: (amount: string) => `Deposit reported: ${amount}`,
    sent: 'Sent',
    viewed: 'Viewed',
    decision: 'Decision',
    converted: 'Converted',
    edit: 'Edit',
    details: 'Details',
    reviewLink: 'Review link',
    converting: 'Converting…',
    convert: 'Convert',
    openInvoice: 'Open invoice',
    draftInvoiceNote: 'This invoice is a draft. Send it to make the client link available.',
    yourDetails: 'Your details',
    businessName: 'Business or full name',
    businessContact: 'Email or phone',
    address: 'Address',
    clientDetails: 'Client details',
    clientName: 'Client or company name',
    clientEmail: 'Client email',
    clientContact: 'Client phone or other contact',
    estimateDetails: 'Estimate details',
    estimateNumber: 'Estimate number',
    issueDate: 'Issue date',
    dueDate: 'Due date',
    taxRate: 'Tax rate (%)',
    lineItems: 'Line items',
    lineItemsHelp: 'Use a clear description and fixed USD rate for each item.',
    item: (index: number) => `Item ${index}`,
    quantity: 'Qty',
    rate: 'Rate (USD)',
    removeItem: (index: number) => `Remove item ${index}`,
    addLine: 'Add line item',
    total: (amount: string) => `Total: ${amount}`,
    deposit: 'Optional fixed deposit (USD)',
    depositPlaceholder: 'No deposit',
    depositHelp:
      'This amount is saved with the estimate for your records. Estimate approval does not collect payment.',
    notes: 'Notes',
    saveDraft: 'Save draft',
    sendSecureLink: 'Send secure link',
    lockedNote:
      'This estimate is locked after sending. Use the review link above to see the client view.',
  },
  deposit: {
    confirmedToast: 'Estimate deposit confirmed',
    rejectedToast: 'Deposit report rejected',
    confirmFailed: 'Could not confirm this estimate deposit',
    rejectFailed: 'Could not reject this deposit report',
    confirm: 'Confirm deposit',
    rejectReport: 'Reject report',
    note: 'Recorded outside PaidQuick; it does not process, hold, or verify the funds.',
  },
  exports: {
    group: 'Accountant exports',
    invoices: 'Export invoices CSV',
    payments: 'Export payments CSV',
    expenses: 'Export expenses CSV',
    defaultLabel: 'Export CSV',
    exporting: 'Exporting…',
    exported: (count: string) => `${count} record(s) exported.`,
    noResults: 'There are no records to export yet.',
    tooLarge: 'Exports support up to 10,000 records and 10 MiB. Narrow the data and try again.',
    signIn: 'Sign in to export your records.',
    proRequired: 'Active Pro access is required to export records.',
    failed: 'The download failed. Please try again.',
  },
  emailVerification: {
    heading: 'Verify your email',
    description: (email: string) =>
      `Confirm ${email} using a verification link. If you haven’t received an email, request one below.`,
    sent: 'Check your inbox for your verification link.',
    failed: 'We could not send the verification email. Please try again shortly.',
    resend: 'Resend verification email',
  },
  documentLanguage: {
    label: 'Customer document language',
    english: 'English',
    spanish: 'Spanish',
    help: 'This changes customer-facing document content only. Your workspace language does not change.',
  },
};

export type DashboardCopy = Widen<typeof en>;

const es: DashboardCopy = {
  common: {
    tryAgain: 'Intentar de nuevo',
    cancel: 'Cancelar',
    close: 'Cerrar',
    saving: 'Guardando…',
    sending: 'Enviando…',
    recipient: 'Destinatario',
    howTo: 'Haz clic aquí para ver cómo',
    verifyEmailBeforeSending: 'Verifica tu correo electrónico antes de enviarle algo a un cliente.',
    genericError: 'Algo salió mal. Inténtalo de nuevo.',
  },
  shell: {
    loading: 'Cargando tu panel...',
    sessionErrorTitle: 'No pudimos verificar tu sesión',
    sessionErrorBody: 'Tu panel sigue aquí. Volveremos a verificar tu sesión automáticamente.',
    checkingAgain: 'Verificando de nuevo…',
    retrySession: 'Volver a verificar la sesión',
    sessionErrorSr: 'Hubo un error al verificar la sesión.',
    redirecting: 'Te llevamos a iniciar sesión...',
    administration: 'Administración',
    openAdministration: 'Abrir administración',
    signOut: 'Cerrar sesión',
    signOutFailed: 'No se pudo cerrar la sesión. Inténtalo de nuevo.',
    yourWorkspace: 'Tu espacio de trabajo',
    account: 'Cuenta',
    adminAccess: 'Acceso de administrador',
    statusUnavailable: 'Estado de la cuenta no disponible',
    checkingAccount: 'Verificando tu cuenta…',
    planPro: 'Pro',
    planFree: 'Gratis',
    trialDaysLeft: (days: number) =>
      `Prueba gratis · ${plural(days, 'queda 1 día', `quedan ${days} días`)}`,
  },
  nav: {
    label: 'Panel',
    overview: 'Inicio',
    payments: 'Pagos',
    income: 'Ingresos e impuestos',
    retainers: 'Cobros recurrentes',
    estimates: 'Cotizaciones',
    refer: 'Recomienda y gana',
    settings: 'Configuración',
  },
  home: {
    checkingAccess: 'Verificando tu acceso a Pro…',
    loadErrorTitle: 'No pudimos cargar tu espacio de trabajo',
    loadErrorBody: 'Tu cuenta sigue protegida. Vuelve a intentarlo en un momento.',
    accessNeeded: 'Necesitas PaidQuick Pro',
    lockedTitle: 'Tu espacio privado te espera cuando estés listo.',
    pausedBody:
      'Tu acceso a Pro está en pausa. Los datos de tu cuenta están guardados y las funciones gratis siguen funcionando.',
    lockedBody:
      'Tu numeración de facturas y tus notas predeterminadas se usan en las facturas que guardas. Los botones de pago, los recordatorios, los depósitos y el resto de este espacio vienen con Pro.',
    pricingLine: `Pro: ${MONTHLY}/mes o ${YEARLY}/año en un solo pago (ahorras ${SAVE}%).`,
    remindersPaused: (count: number) =>
      `${count} ${plural(count, 'recordatorio en pausa', 'recordatorios en pausa')}. Elige un plan para que sigan saliendo.`,
    choosePlan: `Elige tu plan · desde ${MONTHLY}/mes`,
    startTrial: `Empezar prueba gratis de ${TRIAL_DAYS} días · sin tarjeta`,
    seePro: 'Ver PaidQuick Pro',
    freeInvoicesLink: 'Tus facturas y quién todavía te debe',
    badgeOwner: 'Acceso de dueño activo',
    badgeQa: 'Acceso Pro de QA activo',
    badgePro: 'Acceso Pro activo',
    heroTitle: 'Tu espacio de PaidQuick Pro',
    heroBody:
      'Guarda tus propias formas de cobro, agrégalas a tus facturas en línea y correos, y confirma los pagos que reporten tus clientes después de revisar tu cuenta.',
    planOwner: 'Acceso de dueño',
    planQa: 'Acceso Pro de QA',
    planTrial: 'Prueba gratis',
    planYear: 'Año de Pro (prepagado)',
    planSubscription: 'Suscripción Pro',
    ownerBody:
      'Este sitio de PaidQuick es tuyo, así que todas las funciones Pro están activas. No hay ninguna compra de Stripe asociada.',
    qaBody:
      'El acceso de prueba está activo para este negocio de QA. No hay ninguna compra de Stripe asociada.',
    prepaidRunsThrough: (date: string) =>
      `Tu año de Pro prepagado dura hasta el ${date}, después de que termine tu prueba.`,
    buyAnotherYear: `Comprar otro año — ${YEARLY}`,
    renewsNote:
      'Se renueva automáticamente a menos que canceles. Administra tu facturación o cancela en el portal seguro.',
    trialKicker: `Tu prueba gratis de ${TRIAL_DAYS} días · sin tarjeta`,
    trialProgress: (sendsLeft: number, daysLeft: number) =>
      `Te quedan ${sendsLeft} de 10 correos a clientes · ${plural(daysLeft, 'queda 1 día', `quedan ${daysLeft} días`)}`,
    trialEnded: 'Tu prueba terminó',
    sendCap:
      'Ya usaste tus 10 correos a clientes de la prueba. Elige un plan para seguir enviando. Puedes volver a enviar lo que ya mandaste.',
    choosePlanAfterTrial: 'Elige un plan cuando termine tu prueba.',
    seePlanChoices: 'Ver planes',
    checklistPaymentApp: 'Agrega una app de pago',
    checklistClient: 'Agrega un cliente',
    checklistEstimate: 'Envía tu primera cotización',
    startKicker: 'Un primer paso claro',
    startTitle: 'Empieza por donde empieza tu trabajo',
    invoiceTitle: 'Empieza con una factura',
    invoiceDescription:
      'Crea, descarga o envía por correo una factura profesional a tu próximo cliente.',
    invoiceNote: 'Con Pro puedes enviar la factura terminada por correo desde el editor.',
    invoiceCta: 'Abrir factura',
    budgetTitle: 'Planea tu mes',
    budgetDescription: 'Mira lo que entra, lo que sale y lo que te queda.',
    budgetNote: 'Tu plan se queda en este navegador.',
    budgetCta: 'Abrir presupuesto',
    incomeTitle: 'Ingresos e impuestos',
    incomeDescription:
      'Mira lo que ya cobraste, las facturas con saldo pendiente y cuánto apartar para impuestos.',
    incomeNote: 'Elige el porcentaje que quieres apartar de lo que cobras.',
    incomeCta: 'Abrir ingresos',
    paymentsTitle: 'Cobra en línea',
    paymentsDescription:
      'Envía una factura en línea con tus propios enlaces o instrucciones de pago y luego confirma los pagos que reporten tus clientes.',
    paymentsNote: 'Sigue las facturas pendientes, con pago parcial y pagadas.',
    paymentsCta: 'Abrir pagos',
    retainersTitle: 'Programa trabajos que se repiten',
    retainersDescription:
      'Envía facturas recurrentes cada semana, cada mes o con la frecuencia que elijas.',
    retainersNote: 'Tus clientes pagan por su cuenta con las opciones de pago que guardaste.',
    retainersCta: 'Abrir cobros recurrentes',
    estimatesTitle: 'Envía cotizaciones',
    estimatesDescription:
      'Recibe la aprobación del cliente en línea, cobra un depósito opcional y convierte la cotización aceptada en factura.',
    estimatesNote: 'Deja claro el siguiente paso para ti y para tu cliente.',
    estimatesCta: 'Abrir cotizaciones',
    settingsKicker: 'Datos del negocio',
    settingsTitle: 'Configuración',
    settingsBody:
      'Ten listos los datos de tu factura, tus formas de cobro, valores predeterminados, servicios y clientes guardados para el próximo trabajo.',
    languageHeading: 'Idioma del panel',
    languageBody:
      'Elige el idioma de tu panel de PaidQuick. Los documentos de tus clientes mantienen su propio idioma.',
    statusDisclosure: (status: string, periodEnd: string) => {
      if (status === 'trialing')
        return periodEnd ? `Tu prueba termina el ${periodEnd}.` : 'Tu prueba gratis está activa.';
      if (status === 'active')
        return periodEnd ? `Próxima renovación: ${periodEnd}.` : 'Tu suscripción Pro está activa.';
      if (status === 'one_time')
        return periodEnd
          ? `Tu año de Pro prepagado termina el ${periodEnd}. No se renueva automáticamente.`
          : 'Tu año de Pro prepagado no se renueva automáticamente.';
      if (status === 'holiday_ended')
        return periodEnd
          ? `Tu año de Pro prepagado terminó el ${periodEnd}. Los datos de tu cuenta están guardados.`
          : 'Tu año de Pro prepagado terminó. Los datos de tu cuenta están guardados.';
      return 'Tu suscripción Pro está activa.';
    },
  },
  payments: {
    kicker: 'PaidQuick',
    title: 'Quién todavía te debe',
    intro:
      'Revisa tus facturas con saldo pendiente, dale seguimiento a las vencidas y confirma los pagos que reporten tus clientes, todo en un solo lugar.',
    checkingAccess: 'Verificando tu acceso a Pro…',
    unavailableTitle: 'Pagos no disponibles',
    unavailableBody: 'No pudimos verificar tu acceso a Pro en este momento.',
    lockedTitle: 'Pagar ahora es una función de Pro',
    lockedBody:
      'Guarda tus propios enlaces o instrucciones de pago, agrégalos a tus facturas en línea y correos, y deja que tus clientes te reporten sus pagos para que los confirmes.',
    startTrial: `Empezar mi prueba gratis de ${TRIAL_DAYS} días`,
    free: {
      title: 'Tus facturas',
      body: 'Cuenta gratis: cada factura que guardas aparece aquí, con quién todavía te debe. Toca Marcar como pagada cuando llegue el dinero y comparte un enlace sencillo de cualquier factura desde tu propio teléfono.',
      proLine:
        'Pro agrega botones de pago, código QR, correos de PaidQuick, avisos de “Ya pagué”, depósitos, pagos parciales y recordatorios automáticos.',
      seePro: 'Ver PaidQuick Pro',
      newInvoice: 'Hacer una factura',
      empty:
        'Todavía no tienes facturas guardadas. Haz una factura con tu sesión iniciada y toca Guardar factura.',
      shareLink: 'Compartir enlace',
      linkError: 'No se pudo crear el enlace. Inténtalo de nuevo.',
      downloadPdf: 'PDF',
      linkNote:
        'Tu cliente ve la factura y los datos de pago de tus notas. Los botones de pago son parte de Pro.',
    },
    activityTitle: 'Actividad de pagos',
    activityDescription:
      'Pagos anteriores y pagos reportados por tus clientes. Los pagos reportados quedan pendientes hasta que los confirmes.',
    loading: 'Cargando pagos…',
    loadError: 'No pudimos cargar la actividad de pagos.',
    empty:
      'Todavía no hay pagos de facturas en línea. Aparecerán aquí cuando un cliente empiece a pagar.',
    columnInvoice: 'Factura',
    columnClient: 'Cliente',
    columnAmount: 'Monto',
    columnStatus: 'Estado',
    statusConfirmed: 'Pago confirmado',
    statusReported: 'Pago reportado · Pendiente de verificar',
    statusRejected: 'Pago rechazado',
    statusProcessing: 'En proceso',
    statusFailed: 'Falló',
  },
  invoices: {
    summaryLabel: 'Resumen de lo que te deben',
    totalOutstanding: 'Saldo pendiente total',
    totalOverdue: 'Total vencido',
    paidThisMonth: 'Pagado este mes',
    title: 'Facturas',
    description:
      'Tus saldos pendientes aparecen primero desde la factura vencida más antigua. Aquí ves el envío, cuándo la vio tu cliente, los pagos que registraste, los pagos reportados y los pagos confirmados.',
    loading: 'Cargando facturas…',
    loadError: 'No pudimos cargar tus facturas.',
    empty:
      'Todavía no tienes facturas en línea. Envía una factura por correo desde tu espacio Pro para darle seguimiento aquí.',
    columnInvoice: 'Factura',
    columnStatus: 'Estado',
    columnDue: 'Vence',
    columnProgress: 'Avance',
    columnActions: 'Acciones',
    remainingLabel: 'Saldo pendiente',
    dueUnavailable: 'Fecha de vencimiento no disponible',
    overdueDays: (days: number) => `Vencida hace ${days} ${plural(days, 'día', 'días')}`,
    paidOf: (paid: string, total: string) => `${paid} de ${total}`,
    paidOfTotal: (paid: string, total: string) => `${paid} pagado de ${total}`,
    remaining: (amount: string) => `${amount} pendiente`,
    depositRequested: (amount: string) => `Depósito solicitado: ${amount}`,
    partialRequested: (amount: string) => `Pago parcial solicitado: ${amount}`,
    reportedAwaiting: (amount: string) => `${amount} reportado · Pendiente de verificar`,
    includesLateFee: (amount: string) => `Incluye ${amount} de recargo por atraso`,
    paidOutside:
      'Pago registrado fuera de PaidQuick. PaidQuick no procesa, retiene ni verifica el dinero.',
    repeatInvoice: 'Repetir factura',
    repeatInvoiceAria: (number: string) => `Repetir la factura ${number} con la fecha de hoy`,
    repeatInvoiceTitle:
      'Igual que la última vez: una factura nueva con la fecha de hoy, lista para enviar',
    textReminder: 'Recordatorio por texto',
    textReminderAria: (number: string) =>
      `Enviar un recordatorio de pago por mensaje de texto para la factura ${number}`,
    openLink: 'Abrir enlace',
    statusDraft: 'Borrador',
    statusSent: 'Enviada',
    statusViewed: 'Vista',
    statusPartial: 'Pago parcial',
    statusPaymentReported: 'Pago reportado',
    statusPaid: 'Pagada',
    statusOverdue: 'Vencida',
  },
  estimatesPanel: {
    title: 'Cotizaciones guardadas',
    description:
      'Los borradores de cotización son privados y están separados de tus facturas en línea. Abre un borrador para seguir editándolo en el editor.',
    create: 'Crear cotización',
    loading: 'Cargando cotizaciones guardadas…',
    unavailable:
      'Las cotizaciones guardadas no están disponibles ahora. Revisa tu sesión y tu acceso a Pro.',
    empty:
      'Todavía no tienes cotizaciones guardadas. Crea una desde el editor cuando necesites un borrador privado.',
    estimateNumber: (number: string) => `Cotización ${number}`,
    reopenDraft: 'Abrir borrador',
    viewEstimate: 'Ver cotización',
  },
  estimateStatus: {
    draft: 'Borrador',
    sent: 'Enviada',
    accepted: 'Aceptada',
    rejected: 'Rechazada',
    cancelled: 'Cancelada',
    converted: 'Convertida',
  },
  sendInvoice: {
    trigger: 'Enviar factura',
    title: (number: string) => `Enviar factura ${number}`,
    description:
      'Revisa el destinatario actual. La factura queda como Enviada cuando se entrega el correo.',
    loadingRecipient: 'Cargando destinatario…',
    fromSavedClient: 'Correo actual del cliente guardado',
    fromInvoice: 'Correo guardado con esta factura',
    confirmRecipient: 'Confirmo que este es el destinatario correcto para esta factura.',
    sent: (number: string) => `Factura ${number} enviada`,
    failed: 'No pudimos enviar esta factura. Inténtalo de nuevo.',
    confirmAndSend: 'Confirmar y enviar',
  },
  manualPayment: {
    methodCash: 'Efectivo',
    methodCheck: 'Cheque',
    methodZelle: 'Zelle',
    methodVenmo: 'Venmo',
    methodCashApp: 'Cash App',
    methodPaypal: 'PayPal',
    methodOther: 'Otro',
    markPaid: 'Marcar como pagada',
    recordPayment: 'Registrar pago',
    recordExternal: 'Registrar pago recibido',
    fullDescription: (number: string) =>
      `Registra el saldo pendiente completo de ${number}. El monto se vuelve a calcular de forma segura cuando lo envías.`,
    partialDescription: (number: string) =>
      `Registra un pago recibido para ${number}. El saldo se vuelve a calcular de forma segura cuando lo envías.`,
    disclaimer: 'PaidQuick no procesa, retiene ni verifica este dinero.',
    invoiceTotal: 'Total de la factura',
    outstandingBalance: 'Saldo pendiente',
    paymentMethod: 'Forma de pago',
    notSelected: 'Sin elegir',
    amountRecorded: 'Monto a registrar',
    remainingAfter: 'Saldo pendiente aproximado',
    fullBalance: (currency: string) => `Saldo pendiente completo (${currency})`,
    serverNote:
      'El servidor registra el saldo actual, así que un monto viejo en tu navegador no puede inflar este pago.',
    amount: (currency: string) => `Monto (${currency})`,
    chooseMethod: 'Elige una forma de pago',
    note: 'Nota (opcional)',
    notePlaceholder: 'Número de cheque o referencia de la transferencia',
    confirmCheckbox:
      'Confirmo que este pago se hizo fuera de PaidQuick. PaidQuick no procesa, retiene ni verifica este dinero.',
    confirmFirst: 'Confirma que quieres registrar este pago antes de continuar.',
    enterAmount: 'Escribe un monto, por ejemplo 0.50.',
    chooseMethodError: 'Elige cómo te pagaron.',
    alreadyPaid: 'Esta factura ya estaba pagada.',
    recorded: (amount: string) => `Registraste ${amount} como pagado fuera de PaidQuick.`,
    failed: 'No pudimos registrar este pago. Inténtalo de nuevo.',
    notRecorded: 'No se registró el pago.',
    confirmMarkPaid: 'Confirmar y marcar como pagada',
    confirmRecord: 'Confirmar y registrar pago',
  },
  paymentReport: {
    confirm: 'Confirmar pago',
    reject: 'Rechazar',
    markedPaid: 'Factura marcada como pagada',
    confirmed: 'Pago reportado confirmado',
    rejected: 'Pago reportado rechazado',
    confirmFailed: 'No se pudo confirmar este pago reportado',
    rejectFailed: 'No se pudo rechazar este pago reportado',
    note: 'Confirma solo después de revisar el pago fuera de PaidQuick. Los reportes no verifican ni retienen dinero.',
  },
  reminders: {
    trigger: 'Recordatorios',
    title: 'Recordatorios de la factura',
    description: (clientName: string, invoiceNumber: string) =>
      `Elige cuándo PaidQuick le recuerda a ${clientName} sobre la factura ${invoiceNumber}.`,
    paidNote:
      'Esta factura está pagada, así que los próximos recordatorios se detuvieron automáticamente. Aquí sigues viendo el historial de envíos.',
    optedOut: (date: string) => `El cliente pidió no recibir recordatorios automáticos el ${date}.`,
    loading: 'Cargando recordatorios…',
    oneTimeTitle: 'Enviar un recordatorio ahora',
    oneTimeBody:
      'El destinatario, el monto y el enlace seguro de pago se actualizan antes de cada envío.',
    snapshotDiffers: (email: string) =>
      `Esta factura anterior tenía guardado ${email}. El recordatorio usará el correo actual del cliente guardado que ves arriba.`,
    snapshotOnly:
      'No encontramos un cliente guardado que coincida. Esta factura anterior usará el destinatario que tiene guardado.',
    currentBalance: 'Saldo pendiente actual',
    secureLink: 'Enlace seguro de pago',
    loadingPreview: 'Cargando el destinatario y el saldo actual…',
    sendingReminder: 'Enviando recordatorio…',
    coolingDown: 'Espera un momento para reenviar',
    sendTo: (recipient: string) => `Enviar recordatorio a ${recipient}`,
    send: 'Enviar recordatorio',
    cooldownNote: (time: string) =>
      `Hace poco se intentó un envío, así que hay una pausa de seguridad. Vuelve a intentarlo después de las ${time}.`,
    manualHistory: 'Historial de recordatorios manuales',
    acceptedFor: 'Aceptado para entrega a',
    failedFor: 'Falló para',
    attemptedFor: 'Intentado para',
    timingBefore3: '3 días antes del vencimiento',
    timingBefore3Help: 'Un aviso amable antes de que venza el pago.',
    timingDue: 'El día del vencimiento',
    timingDueHelp: 'Un recordatorio el día que vence la factura.',
    timingOverdue3: '3 días vencida',
    timingOverdue3Help: 'Un seguimiento cuando la factura ya pasó su fecha de vencimiento.',
    timingOverdue7: '7 días vencida',
    timingOverdue7Help: 'Un segundo seguimiento para el saldo pendiente.',
    timingOverdue14: '14 días vencida',
    timingOverdue14Help: 'El último seguimiento programado de esta serie de recordatorios.',
    kindBefore3: '3 días antes del vencimiento',
    autoHistory: 'Historial de recordatorios automáticos',
    noAutoHistory: 'Todavía no se ha enviado ningún recordatorio programado para esta factura.',
    subject: 'Asunto',
    message: 'Mensaje',
    placeholders: (list: string) => `Campos que puedes usar: ${list}`,
    resume: 'Reanudar recordatorios',
    pauseAll: 'Pausar todos los recordatorios',
    save: 'Guardar cambios',
    signInRequired: 'Inicia sesión para administrar los recordatorios.',
    proRequired: 'Necesitas PaidQuick Pro activo.',
    loadFailed: 'No pudimos cargar los recordatorios.',
    previewFailed: 'No pudimos cargar el destinatario y el saldo actual.',
    saveFailed: 'No pudimos guardar estos cambios.',
    acceptedNotice: (recipient: string, time: string) =>
      `Recordatorio aceptado para entrega a ${recipient} el ${time}.`,
    acceptedToast: (recipient: string) => `Recordatorio aceptado para ${recipient}`,
    emailChanged:
      'El correo guardado cambió. Revisa el nuevo destinatario antes de volver a intentarlo.',
    requestFailed:
      'No se pudo enviar el recordatorio. Revisa el historial antes de volver a intentarlo.',
    sendFailedToast: 'No se pudo enviar el recordatorio.',
    savedToast: 'Recordatorios guardados.',
    saveFailedToast: 'No se pudieron guardar los recordatorios.',
  },
  estimates: {
    numberLoadFailed:
      'No se pudo cargar el siguiente número de cotización. Toca Nueva cotización para intentarlo de nuevo.',
    numberLoading: 'Cargando el siguiente número de cotización. Inténtalo de nuevo en un momento.',
    depositTooHigh: 'El depósito no puede ser mayor que el total de la cotización.',
    savedToast: 'Cotización guardada',
    sentToast: 'Enlace seguro de la cotización enviado',
    emailChanged: 'El correo guardado cambió. Revisa el nuevo destinatario antes de enviar.',
    convertedToast: 'Cotización convertida en factura',
    loading: 'Cargando cotizaciones…',
    unavailableTitle: 'Las cotizaciones no están disponibles',
    checkPro: 'Revisar acceso a Pro',
    badge: 'Cotizaciones Pro',
    heroTitle: 'Consigue un sí claro antes de facturar.',
    heroBody:
      'Arma una cotización profesional, envía un enlace seguro para que tu cliente la revise y sigue su decisión antes de empezar a facturar.',
    newEstimate: 'Nueva cotización',
    listTitle: 'Tus cotizaciones',
    listBody: 'Los borradores son privados hasta que los envíes.',
    emptyTitle: 'Todavía no tienes cotizaciones',
    emptyBody: 'Crea tu primera cotización y envíale a tu cliente un enlace seguro para aprobarla.',
    editTitle: (number: string) => `Editar ${number}`,
    createTitle: 'Crear una cotización',
    lockedDescription:
      'Esta cotización ya no se puede editar porque se envió. Usa el enlace seguro o conviértela abajo.',
    draftDescription: 'Tu borrador se guarda en tu espacio privado de Pro cuando lo guardas.',
    loadingDraft: 'Cargando borrador…',
    confirmTitle: 'Confirma el destinatario de la cotización',
    confirmBody: 'El enlace para aprobar la cotización se enviará al correo que ves aquí.',
    snapshotNote:
      'Esta cotización anterior usa el correo guardado en el documento. Actualiza el cliente guardado antes de enviar si ese correo ya no es el correcto.',
    send: 'Enviar cotización',
    depositSuffix: (amount: string) => ` · ${amount} de depósito`,
    depositConfirmed: (amount: string) => `Depósito confirmado: ${amount}`,
    depositReported: (amount: string) => `Depósito reportado: ${amount}`,
    sent: 'Enviada',
    viewed: 'Vista',
    decision: 'Decisión',
    converted: 'Convertida',
    edit: 'Editar',
    details: 'Detalles',
    reviewLink: 'Enlace de revisión',
    converting: 'Convirtiendo…',
    convert: 'Convertir en factura',
    openInvoice: 'Abrir factura',
    draftInvoiceNote:
      'Esta factura es un borrador. Envíala para que el enlace del cliente esté disponible.',
    yourDetails: 'Tus datos',
    businessName: 'Nombre del negocio o nombre completo',
    businessContact: 'Correo o teléfono',
    address: 'Dirección',
    clientDetails: 'Datos del cliente',
    clientName: 'Nombre del cliente o empresa',
    clientEmail: 'Correo del cliente',
    clientContact: 'Teléfono u otro contacto del cliente',
    estimateDetails: 'Datos de la cotización',
    estimateNumber: 'Número de cotización',
    issueDate: 'Fecha de emisión',
    dueDate: 'Fecha de vencimiento',
    taxRate: 'Impuesto (%)',
    lineItems: 'Artículos',
    lineItemsHelp: 'Usa una descripción clara y un precio fijo en USD para cada artículo.',
    item: (index: number) => `Artículo ${index}`,
    quantity: 'Cant.',
    rate: 'Precio (USD)',
    removeItem: (index: number) => `Quitar artículo ${index}`,
    addLine: 'Agregar artículo',
    total: (amount: string) => `Total: ${amount}`,
    deposit: 'Depósito fijo opcional (USD)',
    depositPlaceholder: 'Sin depósito',
    depositHelp:
      'Este monto se guarda con la cotización para tus registros. Aprobar la cotización no cobra el pago.',
    notes: 'Notas',
    saveDraft: 'Guardar borrador',
    sendSecureLink: 'Enviar enlace seguro',
    lockedNote:
      'Esta cotización ya no se puede editar porque se envió. Usa el enlace de revisión de arriba para ver lo que ve tu cliente.',
  },
  deposit: {
    confirmedToast: 'Depósito de la cotización confirmado',
    rejectedToast: 'Depósito reportado rechazado',
    confirmFailed: 'No se pudo confirmar este depósito',
    rejectFailed: 'No se pudo rechazar este depósito reportado',
    confirm: 'Confirmar depósito',
    rejectReport: 'Rechazar reporte',
    note: 'Registrado fuera de PaidQuick; PaidQuick no procesa, retiene ni verifica el dinero.',
  },
  exports: {
    group: 'Exportar para tu contador',
    invoices: 'Exportar facturas (CSV)',
    payments: 'Exportar pagos (CSV)',
    expenses: 'Exportar gastos (CSV)',
    defaultLabel: 'Exportar CSV',
    exporting: 'Exportando…',
    exported: (count: string) => `Se exportaron ${count} registro(s).`,
    noResults: 'Todavía no hay registros para exportar.',
    tooLarge:
      'Puedes exportar hasta 10,000 registros y 10 MiB. Reduce los datos e inténtalo de nuevo.',
    signIn: 'Inicia sesión para exportar tus registros.',
    proRequired: 'Necesitas Pro activo para exportar registros.',
    failed: 'La descarga falló. Inténtalo de nuevo.',
  },
  emailVerification: {
    heading: 'Verifica tu correo',
    description: (email: string) =>
      `Confirma ${email} con un enlace de verificación. Si no te llegó el correo, pide otro abajo.`,
    sent: 'Revisa tu bandeja de entrada para encontrar tu enlace de verificación.',
    failed: 'No pudimos enviar el correo de verificación. Inténtalo de nuevo en un momento.',
    resend: 'Reenviar correo de verificación',
  },
  documentLanguage: {
    label: 'Idioma del documento para el cliente',
    english: 'Inglés',
    spanish: 'Español',
    help: 'Esto solo cambia el idioma de lo que ve tu cliente. El idioma de tu panel no cambia.',
  },
};

export const DASHBOARD_COPY: Record<UiLanguage, DashboardCopy> = { en, es };

export function dashboardCopy(language: UiLanguage): DashboardCopy {
  return DASHBOARD_COPY[language];
}

/** Intl locale for dashboard dates and money: US Spanish keeps "$" and US number format. */
export function dashboardLocale(language: UiLanguage): 'en-US' | 'es-US' {
  return language === 'es' ? 'es-US' : 'en-US';
}

export function formatDashboardMoney(
  cents: number,
  currency: string,
  language: UiLanguage,
): string {
  return new Intl.NumberFormat(dashboardLocale(language), { style: 'currency', currency }).format(
    cents / 100,
  );
}

export function formatDashboardDate(
  value: Date | string | number,
  language: UiLanguage,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(dashboardLocale(language), options).format(date);
}
