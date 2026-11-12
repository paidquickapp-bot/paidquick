// @polsia:user-owned — "Customer not paying?" kit: steps, letter templates and lien basics (EN/ES).
// General information only. Every version ends with the "talk to a licensed attorney" notice.
import Link from 'next/link';
import { CopyTemplateButton } from '@/components/custom/copy-template-button';

type Lang = 'en' | 'es';

interface Step {
  when: string;
  title: string;
  body: string;
}
interface Template {
  id: string;
  title: string;
  use: string;
  text: string;
}

const LEGAL_NOTICE = {
  en: 'This guide is general information, not legal advice. Laws, notices and deadlines differ by state and change over time. Talk to a licensed attorney in your state before you file a lien, send a legal notice, or take legal action.',
  es: 'Esta guía es información general, no asesoría legal. Las leyes, avisos y plazos cambian según el estado y con el tiempo. Habla con un abogado con licencia en tu estado antes de presentar un gravamen, enviar un aviso legal o tomar acción legal.',
};

export const NOT_PAID_KIT = {
  en: {
    eyebrow: 'Free kit for contractors and freelancers',
    title: 'Customer not paying? What to do next',
    intro:
      'A calm, step-by-step plan to get paid: what to check first, what to send and when, ready-to-copy letters, and the basics of a mechanic’s lien. Free, in English and Spanish.',
    contents: 'In this guide',
    checkTitle: 'First, check your paperwork',
    checkItems: [
      'Is the invoice clear? Each day, hours, rate and materials on their own line, with a total, a due date and how to pay.',
      'Did it go to the right person, at the right email or phone number?',
      'Do you have your records together? The estimate or agreement, texts and emails, photos of the finished work, receipts and the invoice.',
      'Is anything in dispute? If the customer says part of the work is wrong, talk about that part. Ask them to pay the amount nobody disputes now.',
    ],
    stepsTitle: 'The step-by-step plan',
    steps: [
      {
        when: 'Due date to 3 days late',
        title: 'Send a friendly reminder',
        body: 'Most late payments are simply forgotten. Keep it short and polite, and include the invoice number, amount and how to pay.',
      },
      {
        when: '7 to 10 days late',
        title: 'Send a firm reminder, then call',
        body: 'Say the invoice is overdue and ask for a payment date. A short phone call often works better than a fourth text. Write down what they say.',
      },
      {
        when: 'About 2 weeks late',
        title: 'Offer a payment plan in writing',
        body: 'If money is tight for them, offer two or three payments with dates. Put it in writing and get a “yes” back by text or email.',
      },
      {
        when: '3 to 4 weeks late',
        title: 'Send a final demand letter',
        body: 'Give a clear deadline (for example 10 days), the amount, and what you will do next if it isn’t paid. Send it in a way you can prove, such as email plus certified mail.',
      },
      {
        when: 'Work on a home or building',
        title: 'Notice of intent to lien',
        body: 'If you improved real property (a house, building or land), many states let you warn the owner that you will file a lien. Some states require this notice; check your state’s rules first.',
      },
      {
        when: 'Before your state’s deadline',
        title: 'File a mechanic’s lien',
        body: 'A lien is a legal claim on the property for the unpaid work. It has strict notice and filing deadlines. See the lien basics below and talk to an attorney.',
      },
      {
        when: 'If it’s still unpaid',
        title: 'Small claims court or a collection agency',
        body: 'Small claims court handles smaller amounts without needing a lawyer; the limit depends on your state. A collection agency keeps a share of what it collects.',
      },
    ] satisfies Step[],
    lienTitle: 'Mechanic’s lien basics',
    lienItems: [
      'What it is: a legal claim against the property where you did the work or supplied materials. It can stop the owner from selling or refinancing until the claim is settled.',
      'Who can use it: usually contractors, subcontractors, laborers and suppliers who improved real property. Many states require you to hold the right contractor license.',
      'Deadlines are strict and differ by state. Some states require a preliminary notice early in the job. The lien itself must usually be recorded within a set number of days after your last work, often between 60 and 120 days.',
      'Example: in Florida, a claim of lien generally must be recorded within 90 days after the final furnishing of labor or materials, and a lawsuit to enforce it generally must be filed within 1 year. Check current law before relying on this.',
      'Florida note 1, Notice to Owner: if you did not contract directly with the owner (for example, you are a subcontractor or supplier), Florida generally requires you to serve a Notice to Owner no later than 45 days after you start work or deliver materials. Miss it and you may lose the right to a lien (Fla. Stat. 713.06).',
      'Florida note 2, contract wording: if you contract directly with the owner of a home with up to 4 units and the contract is over $2,500, Florida requires a specific notice about the Construction Lien Law to be printed in the contract. Leaving it out can affect whether you can enforce a lien (Fla. Stat. 713.015). Check current law and talk to an attorney.',
      'Get it right: a lien with the wrong amount, owner or property, or one filed late, can be thrown out, and an exaggerated lien can bring penalties. This is the step where an attorney is most worth it.',
    ],
    doTitle: 'Do',
    doItems: [
      'Stay polite and stick to facts: amount, invoice number, dates.',
      'Keep copies of everything you send and receive.',
      'Ask for the undisputed amount now, even if part of the bill is in question.',
      'Use a written agreement and a deposit on the next job.',
    ],
    dontTitle: 'Don’t',
    dontItems: [
      'Threaten jail, the police, or things you can’t legally do.',
      'Contact their employer, family or neighbors about the debt.',
      'Post about the customer on social media.',
      'Take back materials or damage work without legal advice.',
    ],
    templatesTitle: 'Copy-and-send templates',
    templatesIntro:
      'Replace everything in [brackets]. Keep a copy of what you send. The free invoice page can also fill in a polite reminder for you.',
    copy: 'Copy',
    copied: 'Copied',
    templates: [
      {
        id: 'en-text-friendly',
        title: 'Text: friendly reminder',
        use: 'Due date to 3 days late',
        text: 'Hi [Customer name], just a friendly reminder that invoice [#] for [$amount] is due [date]. Payment options are on the invoice. Let me know if you have any questions. Thank you!\n\n[Your name / business]',
      },
      {
        id: 'en-text-firm',
        title: 'Text: firm reminder',
        use: '7 to 10 days late',
        text: 'Hi [Customer name], invoice [#] for [$amount] was due [date] and is still unpaid. Could you send payment today, or let me know when I can expect it? Thank you.\n\n[Your name / business]',
      },
      {
        id: 'en-email-plan',
        title: 'Email: payment plan offer',
        use: 'About 2 weeks late',
        text: 'Subject: Invoice [#]: payment plan option\n\nHi [Customer name],\n\nInvoice [#] for [$amount] for [job] is now [number] days past due. If paying it all at once is hard right now, I can split it into payments:\n\n- [$amount] by [date]\n- [$amount] by [date]\n\nPlease reply “Yes” to agree to this plan, or call me at [phone] to talk about it. If I don’t hear back by [date], the full balance stays due.\n\nThank you,\n[Your name]\n[Business] · [Phone] · [Email]',
      },
      {
        id: 'en-letter-final',
        title: 'Letter: final demand for payment',
        use: '3 to 4 weeks late',
        text: '[Your business name]\n[Address] · [Phone] · [Email]\n\n[Date]\n\n[Customer name]\n[Customer address]\n\nRe: FINAL DEMAND FOR PAYMENT: Invoice [#]\n\nDear [Customer name],\n\nOn [date(s)] I completed [description of work] at [job address], as agreed on [date of estimate/agreement]. I sent invoice [#] for [$amount] on [date], due [due date]. I sent reminders on [dates]. The balance of [$amount] is still unpaid.\n\nPlease pay the full balance by [deadline, e.g. 10 days from today] by [payment methods]. If you believe any part of this invoice is wrong, please contact me in writing before that date so we can resolve it.\n\nIf the balance is not paid or resolved by [deadline], I intend to pursue the remedies available to me, which may include [filing a claim of lien on the property / filing in small claims court / referring the account to collection].\n\nSincerely,\n[Your name]\n[Business]\n\nEnclosed: copy of invoice [#]',
      },
      {
        id: 'en-letter-nol',
        title: 'Letter: notice of intent to lien',
        use: 'Work on real property; check your state’s rules and deadlines first',
        text: '[Your business name] · [License # if required] \n[Address] · [Phone] · [Email]\n\n[Date]\n\nTo the property owner: [Owner name]\n[Owner mailing address]\n\nProperty: [Job address / legal description if required]\n\nRe: NOTICE OF INTENT TO FILE A LIEN\n\nDear [Owner name],\n\n[Business] furnished [labor / materials] for [description of work] at the property above from [first date] to [last date]. The amount of [$amount] remains unpaid under invoice [#].\n\nIf the balance is not paid within [number] days of this notice, we intend to record a claim of lien against the property as allowed by [state] law.\n\nTo resolve this, please pay [$amount] by [date] by [payment methods] or contact me at [phone].\n\nSincerely,\n[Your name], [Title]\n[Business]\n\nNote: Some states require specific wording, delivery methods or timing for this notice. Have an attorney review it before you send it.',
      },
    ] satisfies Template[],
    toolsTitle: 'Make the next job easier',
    toolsBody:
      'Send itemized invoices and ask for a deposit before you start. The free invoice page also has a free “copy a polite reminder” button in English and Spanish. With PaidQuick Pro, reminders go out automatically on a schedule, and estimates can collect a deposit before work starts. 7-day free trial, no card, then $5/month or $39/year.',
    toolsCta: 'Make a free invoice',
    toolsHref: '/invoice',
    legalTitle: 'Before you take legal action',
    legal: LEGAL_NOTICE.en,
    switchLabel: 'Leer en español',
    switchHref: '/es/cliente-no-paga',
  },
  es: {
    eyebrow: 'Kit gratis para contratistas e independientes',
    title: '¿El cliente no te paga? Qué hacer ahora',
    intro:
      'Un plan tranquilo, paso a paso, para cobrar: qué revisar primero, qué enviar y cuándo, cartas listas para copiar y lo básico del gravamen de construcción (mechanic’s lien). Gratis, en español e inglés.',
    contents: 'En esta guía',
    checkTitle: 'Primero, revisa tus papeles',
    checkItems: [
      '¿La factura es clara? Cada día, horas, tarifa y materiales en su propia línea, con total, fecha de vencimiento y cómo pagar.',
      '¿Llegó a la persona correcta, al correo o teléfono correcto?',
      '¿Tienes tus registros juntos? La cotización o acuerdo, mensajes y correos, fotos del trabajo terminado, recibos y la factura.',
      '¿Hay algo en disputa? Si el cliente dice que parte del trabajo está mal, hablen de esa parte. Pídele que pague ya la cantidad que nadie discute.',
    ],
    stepsTitle: 'El plan paso a paso',
    steps: [
      {
        when: 'Del vencimiento a 3 días tarde',
        title: 'Envía un recordatorio amable',
        body: 'La mayoría de los pagos atrasados son un simple olvido. Que sea corto y amable, con el número de factura, la cantidad y cómo pagar.',
      },
      {
        when: '7 a 10 días tarde',
        title: 'Envía un recordatorio firme y llama',
        body: 'Di que la factura está vencida y pide una fecha de pago. Una llamada corta funciona mejor que un cuarto mensaje. Anota lo que te digan.',
      },
      {
        when: 'Unas 2 semanas tarde',
        title: 'Ofrece un plan de pagos por escrito',
        body: 'Si al cliente le falta dinero, ofrece dos o tres pagos con fechas. Ponlo por escrito y pide un “sí” por mensaje o correo.',
      },
      {
        when: '3 a 4 semanas tarde',
        title: 'Envía una carta de exigencia final',
        body: 'Da una fecha límite clara (por ejemplo, 10 días), la cantidad y lo que harás si no paga. Envíala de una forma que puedas comprobar, como correo electrónico y correo certificado.',
      },
      {
        when: 'Trabajo en una casa o edificio',
        title: 'Aviso de intención de gravamen',
        body: 'Si mejoraste una propiedad (casa, edificio o terreno), muchos estados te permiten avisar al dueño que presentarás un gravamen. Algunos estados lo exigen; revisa primero las reglas de tu estado.',
      },
      {
        when: 'Antes del plazo de tu estado',
        title: 'Presenta un gravamen (mechanic’s lien)',
        body: 'El gravamen es un reclamo legal sobre la propiedad por el trabajo no pagado. Tiene plazos estrictos de aviso y de registro. Lee lo básico abajo y habla con un abogado.',
      },
      {
        when: 'Si sigue sin pagar',
        title: 'Corte de reclamos menores o agencia de cobro',
        body: 'La corte de reclamos menores (small claims) atiende cantidades pequeñas sin necesidad de abogado; el límite depende de tu estado. Una agencia de cobro se queda con una parte de lo que cobra.',
      },
    ] satisfies Step[],
    lienTitle: 'Lo básico del gravamen de construcción',
    lienItems: [
      'Qué es: un reclamo legal contra la propiedad donde hiciste el trabajo o pusiste materiales. Puede impedir que el dueño la venda o refinancie hasta que se resuelva.',
      'Quién lo puede usar: normalmente contratistas, subcontratistas, trabajadores y proveedores que mejoraron una propiedad. Muchos estados exigen tener la licencia de contratista correcta.',
      'Los plazos son estrictos y cambian según el estado. Algunos estados exigen un aviso preliminar al inicio del trabajo. El gravamen normalmente se debe registrar dentro de cierto número de días después de tu último día de trabajo, muchas veces entre 60 y 120 días.',
      'Ejemplo: en Florida, el reclamo de gravamen (claim of lien) generalmente se debe registrar dentro de los 90 días después de la última entrega de trabajo o materiales, y la demanda para hacerlo valer generalmente se debe presentar dentro de 1 año. Verifica la ley vigente antes de basarte en esto.',
      'Florida, nota 1, aviso al dueño (Notice to Owner): si no tienes contrato directo con el dueño (por ejemplo, eres subcontratista o proveedor), Florida generalmente exige enviar un Notice to Owner a más tardar 45 días después de empezar el trabajo o entregar materiales. Si no lo envías, puedes perder el derecho al gravamen (Fla. Stat. 713.06).',
      'Florida, nota 2, texto del contrato: si contratas directamente con el dueño de una vivienda de hasta 4 unidades y el contrato es de más de $2,500, Florida exige que el contrato incluya un aviso específico sobre la ley de gravámenes de construcción. Si falta, puede afectar si puedes hacer valer un gravamen (Fla. Stat. 713.015). Verifica la ley vigente y habla con un abogado.',
      'Hazlo bien: un gravamen con la cantidad, el dueño o la propiedad equivocados, o presentado tarde, puede ser anulado, y uno exagerado puede traer multas. Este es el paso donde más vale la pena un abogado.',
    ],
    doTitle: 'Sí',
    doItems: [
      'Mantén la calma y quédate con los hechos: cantidad, número de factura, fechas.',
      'Guarda copias de todo lo que envías y recibes.',
      'Pide ya la cantidad que no está en disputa, aunque parte de la cuenta esté en duda.',
      'En el próximo trabajo, usa un acuerdo por escrito y pide un depósito.',
    ],
    dontTitle: 'No',
    dontItems: [
      'No amenaces con cárcel, la policía o cosas que no puedes hacer legalmente.',
      'No contactes a su empleador, familia o vecinos por la deuda.',
      'No publiques sobre el cliente en redes sociales.',
      'No te lleves materiales ni dañes el trabajo sin asesoría legal.',
    ],
    templatesTitle: 'Plantillas para copiar y enviar',
    templatesIntro:
      'Reemplaza todo lo que está entre [corchetes]. Guarda una copia de lo que envíes. La página de factura gratis también puede llenar un recordatorio amable por ti.',
    copy: 'Copiar',
    copied: 'Copiado',
    templates: [
      {
        id: 'es-text-friendly',
        title: 'Mensaje: recordatorio amable',
        use: 'Del vencimiento a 3 días tarde',
        text: 'Hola [Nombre del cliente], le recuerdo amablemente que la factura [#] por [$cantidad] vence el [fecha]. Las opciones de pago están en la factura. Si tiene alguna pregunta, con gusto le ayudo. ¡Gracias!\n\n[Tu nombre / negocio]',
      },
      {
        id: 'es-text-firm',
        title: 'Mensaje: recordatorio firme',
        use: '7 a 10 días tarde',
        text: 'Hola [Nombre del cliente], la factura [#] por [$cantidad] venció el [fecha] y sigue pendiente. ¿Podría enviar el pago hoy o decirme cuándo puedo esperarlo? Gracias.\n\n[Tu nombre / negocio]',
      },
      {
        id: 'es-email-plan',
        title: 'Correo: oferta de plan de pagos',
        use: 'Unas 2 semanas tarde',
        text: 'Asunto: Factura [#]: opción de plan de pagos\n\nHola [Nombre del cliente]:\n\nLa factura [#] por [$cantidad] por [trabajo] tiene [número] días de atraso. Si pagar todo de una vez es difícil ahora, puedo dividirlo en pagos:\n\n- [$cantidad] a más tardar el [fecha]\n- [$cantidad] a más tardar el [fecha]\n\nResponda “Sí” para aceptar este plan, o llámeme al [teléfono] para hablarlo. Si no tengo respuesta antes del [fecha], el saldo completo sigue pendiente.\n\nGracias,\n[Tu nombre]\n[Negocio] · [Teléfono] · [Correo]',
      },
      {
        id: 'es-letter-final',
        title: 'Carta: exigencia final de pago',
        use: '3 a 4 semanas tarde',
        text: '[Nombre de tu negocio]\n[Dirección] · [Teléfono] · [Correo]\n\n[Fecha]\n\n[Nombre del cliente]\n[Dirección del cliente]\n\nAsunto: EXIGENCIA FINAL DE PAGO: Factura [#]\n\nEstimado/a [Nombre del cliente]:\n\nEl [fecha(s)] terminé [descripción del trabajo] en [dirección del trabajo], según lo acordado el [fecha de la cotización o acuerdo]. Envié la factura [#] por [$cantidad] el [fecha], con vencimiento el [fecha de vencimiento]. Envié recordatorios el [fechas]. El saldo de [$cantidad] sigue sin pagarse.\n\nPor favor pague el saldo completo a más tardar el [fecha límite, por ejemplo 10 días desde hoy] por [métodos de pago]. Si cree que alguna parte de esta factura es incorrecta, comuníquese conmigo por escrito antes de esa fecha para resolverlo.\n\nSi el saldo no se paga ni se resuelve antes del [fecha límite], tengo la intención de usar los recursos a mi alcance, que pueden incluir [registrar un gravamen sobre la propiedad / presentar un reclamo en la corte de reclamos menores / enviar la cuenta a cobranza].\n\nAtentamente,\n[Tu nombre]\n[Negocio]\n\nAdjunto: copia de la factura [#]',
      },
      {
        id: 'es-letter-nol',
        title: 'Carta: aviso de intención de gravamen',
        use: 'Trabajo en una propiedad; revisa primero las reglas y plazos de tu estado',
        text: '[Nombre de tu negocio] · [N.º de licencia si se requiere]\n[Dirección] · [Teléfono] · [Correo]\n\n[Fecha]\n\nAl dueño de la propiedad: [Nombre del dueño]\n[Dirección postal del dueño]\n\nPropiedad: [Dirección del trabajo / descripción legal si se requiere]\n\nAsunto: AVISO DE INTENCIÓN DE REGISTRAR UN GRAVAMEN\n\nEstimado/a [Nombre del dueño]:\n\n[Negocio] proporcionó [mano de obra / materiales] para [descripción del trabajo] en la propiedad indicada, del [primera fecha] al [última fecha]. La cantidad de [$cantidad] sigue sin pagarse según la factura [#].\n\nSi el saldo no se paga dentro de [número] días a partir de este aviso, tenemos la intención de registrar un reclamo de gravamen contra la propiedad, según lo permite la ley de [estado].\n\nPara resolverlo, por favor pague [$cantidad] a más tardar el [fecha] por [métodos de pago] o comuníquese conmigo al [teléfono].\n\nAtentamente,\n[Tu nombre], [Cargo]\n[Negocio]\n\nNota: Algunos estados exigen palabras, formas de entrega o plazos específicos para este aviso. Pide a un abogado que lo revise antes de enviarlo.',
      },
    ] satisfies Template[],
    toolsTitle: 'Que el próximo trabajo sea más fácil',
    toolsBody:
      'Envía facturas detalladas y pide un depósito antes de empezar. La página de factura gratis también tiene un botón gratis para “copiar un recordatorio amable” en español e inglés. Con PaidQuick Pro, los recordatorios salen solos según un calendario, y las cotizaciones pueden cobrar un depósito antes de empezar. Prueba gratis de 7 días, sin tarjeta; luego $5/mes o $39/año.',
    toolsCta: 'Haz una factura gratis',
    toolsHref: '/invoice?lang=es',
    legalTitle: 'Antes de tomar acción legal',
    legal: LEGAL_NOTICE.es,
    switchLabel: 'Read in English',
    switchHref: '/help/customer-not-paying',
  },
};

const linkClass =
  'font-semibold text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';
const h2Class = 'font-display text-3xl leading-tight tracking-tight sm:text-4xl';

export function NotPaidKit({ lang }: { lang: Lang }) {
  const c = NOT_PAID_KIT[lang];
  const contents = [
    { id: 'check', label: c.checkTitle },
    { id: 'steps', label: c.stepsTitle },
    { id: 'lien', label: c.lienTitle },
    { id: 'templates', label: c.templatesTitle },
  ];
  return (
    <main className="blog-page bg-background text-foreground" lang={lang}>
      <article className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-24">
        <header className="mx-auto max-w-3xl border-b border-border pb-12 text-center sm:pb-16">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            {c.eyebrow}
          </p>
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
            {c.title}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
            {c.intro}
          </p>
          <p className="mt-6 text-sm">
            <Link href={c.switchHref} className={linkClass} hrefLang={lang === 'en' ? 'es' : 'en'}>
              {c.switchLabel}
            </Link>
          </p>
        </header>

        <div className="mx-auto mt-12 max-w-3xl">
          <aside className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm leading-6">
            {c.legal}
          </aside>

          <nav
            aria-label={c.contents}
            className="my-12 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
          >
            <h2 className="font-display text-2xl tracking-tight">{c.contents}</h2>
            <ol className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {contents.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className={linkClass}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="space-y-14 text-base leading-8 sm:text-lg sm:leading-9">
            <section aria-labelledby="check">
              <h2 id="check" className={h2Class}>
                {c.checkTitle}
              </h2>
              <ul className="mt-5 list-disc space-y-3 pl-6">
                {c.checkItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="steps">
              <h2 id="steps" className={h2Class}>
                {c.stepsTitle}
              </h2>
              <ol className="mt-6 space-y-5">
                {c.steps.map((step, index) => (
                  <li
                    key={step.title}
                    className="rounded-2xl border border-border bg-card p-5 shadow-sm"
                  >
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
                      {index + 1}. {step.when}
                    </p>
                    <h3 className="mt-1 text-xl font-semibold">{step.title}</h3>
                    <p className="mt-2 text-base leading-7 text-muted-foreground">{step.body}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="lien">
              <h2 id="lien" className={h2Class}>
                {c.lienTitle}
              </h2>
              <ul className="mt-5 list-disc space-y-3 pl-6">
                {c.lienItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-card p-5">
                  <h3 className="text-lg font-semibold">{c.doTitle}</h3>
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-base leading-7">
                    {c.doItems.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-border bg-card p-5">
                  <h3 className="text-lg font-semibold">{c.dontTitle}</h3>
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-base leading-7">
                    {c.dontItems.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section aria-labelledby="templates">
              <h2 id="templates" className={h2Class}>
                {c.templatesTitle}
              </h2>
              <p className="mt-5">{c.templatesIntro}</p>
              <div className="mt-6 space-y-6">
                {c.templates.map((template) => (
                  <div
                    key={template.id}
                    className="rounded-2xl border border-border bg-card p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold">{template.title}</h3>
                        <p className="text-sm text-muted-foreground">{template.use}</p>
                      </div>
                      <CopyTemplateButton
                        text={`${template.text}\n\n---\n${c.legal}`}
                        label={c.copy}
                        copiedLabel={c.copied}
                        templateId={template.id}
                      />
                    </div>
                    <pre className="mt-4 whitespace-pre-wrap break-words rounded-xl bg-muted p-4 font-sans text-sm leading-6">
                      {template.text}
                    </pre>
                  </div>
                ))}
              </div>
            </section>

            <section
              aria-labelledby="tools"
              className="rounded-3xl border border-border bg-card p-6 sm:p-8"
            >
              <h2 id="tools" className="font-display text-2xl tracking-tight sm:text-3xl">
                {c.toolsTitle}
              </h2>
              <p className="mt-4 text-base leading-7">{c.toolsBody}</p>
              <Link
                href={c.toolsHref}
                className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 text-base font-semibold text-primary-foreground hover:bg-primary/90"
              >
                {c.toolsCta}
              </Link>
            </section>

            <section
              aria-labelledby="legal"
              className="rounded-3xl border-2 border-amber-500/60 bg-amber-500/10 p-6 sm:p-8"
            >
              <h2 id="legal" className="font-display text-2xl tracking-tight sm:text-3xl">
                {c.legalTitle}
              </h2>
              <p className="mt-4 text-base leading-7">{c.legal}</p>
            </section>
          </div>
        </div>
      </article>
    </main>
  );
}
