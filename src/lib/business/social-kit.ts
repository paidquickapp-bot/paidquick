// @polsia:user-owned — ready-to-post social kit shown in Refer & Earn.
//
// Images and reels live in /public/social-kit (rendered from HTML designs, sample data only).
// Every caption carries the member's own referral link and the reward disclosure the
// program terms require for public posts.

export type SocialKitLanguage = 'en' | 'es';
export type SocialKitKind = 'reel' | 'post';

export interface SocialKitItem {
  id: string;
  kind: SocialKitKind;
  title: Record<SocialKitLanguage, string>;
  caption: Record<SocialKitLanguage, (link: string) => string>;
}

const DISCLOSURE: Record<SocialKitLanguage, string> = {
  en: '(I earn a referral reward if you join Pro.) #ad',
  es: '(Gano una recompensa si te unes a Pro.) #publicidad',
};

const TAGS: Record<SocialKitLanguage, string> = {
  en: '#smallbusiness #invoice #contractor #lawncare #getpaid',
  es: '#pequeñosnegocios #facturas #contratistas #jardineria #emprendedores',
};

function withFooter(language: SocialKitLanguage, body: string): string {
  return `${body}\n\n${DISCLOSURE[language]}\n${TAGS[language]}`;
}

export const SOCIAL_KIT_ITEMS: readonly SocialKitItem[] = [
  {
    id: 'reel-1',
    kind: 'reel',
    title: { en: 'Still waiting on that payment?', es: '¿Todavía esperando ese pago?' },
    caption: {
      en: (link) =>
        withFooter(
          'en',
          `Still waiting on that payment? 😩 I send my invoices with PaidQuick now. My clients tap Venmo, Cash App, PayPal or Zelle right on the invoice and I get paid.\n\nFree invoices, no signup. Try Pro free for 14 days with my link: ${link}`,
        ),
      es: (link) =>
        withFooter(
          'es',
          `¿Todavía esperando ese pago? 😩 Ahora mando mis facturas con PaidQuick. Mis clientes tocan Venmo, Cash App, PayPal o Zelle en la factura y me pagan.\n\nFacturas gratis, sin registro. Prueba Pro gratis 14 días con mi enlace: ${link}`,
        ),
    },
  },
  {
    id: 'reel-2',
    kind: 'reel',
    title: {
      en: 'Invoice from my truck in 60 seconds',
      es: 'Facturo desde mi camioneta en 60 segundos',
    },
    caption: {
      en: (link) =>
        withFooter(
          'en',
          `How I invoice from my truck in 60 seconds 🚚 1) Add your business 2) Add the job 3) Send the link or download the PDF. Done before I leave the driveway.\n\nMake yours free here: ${link}`,
        ),
      es: (link) =>
        withFooter(
          'es',
          `Cómo facturo desde mi camioneta en 60 segundos 🚚 1) Agrega tu negocio 2) Agrega el trabajo 3) Manda el enlace o descarga el PDF. Listo antes de salir de la entrada.\n\nHaz la tuya gratis aquí: ${link}`,
        ),
    },
  },
  {
    id: 'reel-3',
    kind: 'reel',
    title: { en: 'Stop giving away a cut', es: 'Deja de regalar una parte' },
    caption: {
      en: (link) =>
        withFooter(
          'en',
          `Stop giving away a cut of every job 💸 PaidQuick takes $0 of your payments. Clients pay you directly with Venmo, Cash App, PayPal or Zelle.\n\nFree invoices. Pro is $5/month or $39/year. 14-day free trial with my link: ${link}`,
        ),
      es: (link) =>
        withFooter(
          'es',
          `Deja de regalar una parte de cada trabajo 💸 PaidQuick no se queda con nada de tus pagos. Tus clientes te pagan directo con Venmo, Cash App, PayPal o Zelle.\n\nFacturas gratis. Pro cuesta $5 al mes o $39 al año. Prueba gratis 14 días con mi enlace: ${link}`,
        ),
    },
  },
  {
    id: 'post-1',
    kind: 'post',
    title: { en: 'Get paid for every job', es: 'Cobra cada trabajo' },
    caption: {
      en: (link) =>
        withFooter(
          'en',
          `Get paid for every job 🧾 I make my invoices free with PaidQuick, with my Venmo, Cash App, PayPal and Zelle right on them so clients know exactly how to pay.\n\nTry it with my link (14-day free Pro trial): ${link}`,
        ),
      es: (link) =>
        withFooter(
          'es',
          `Cobra cada trabajo 🧾 Hago mis facturas gratis con PaidQuick, con mi Venmo, Cash App, PayPal y Zelle incluidos para que mis clientes sepan cómo pagarme.\n\nPruébalo con mi enlace (14 días gratis de Pro): ${link}`,
        ),
    },
  },
  {
    id: 'post-2',
    kind: 'post',
    title: { en: 'Stop chasing payments', es: 'Deja de perseguir pagos' },
    caption: {
      en: (link) =>
        withFooter(
          'en',
          `Stop chasing payments 📲 I send one link. My client taps "Pay with Venmo" (or Cash App, PayPal, Zelle) and it's done. No more awkward "just checking in" texts.\n\n14-day free Pro trial with my link: ${link}`,
        ),
      es: (link) =>
        withFooter(
          'es',
          `Deja de perseguir pagos 📲 Mando un enlace. Mi cliente toca "Pagar con Venmo" (o Cash App, PayPal, Zelle) y listo. Se acabaron los mensajes incómodos para cobrar.\n\n14 días gratis de Pro con mi enlace: ${link}`,
        ),
    },
  },
  {
    id: 'post-3',
    kind: 'post',
    title: { en: 'Pro for $5', es: 'Pro por $5' },
    caption: {
      en: (link) =>
        withFooter(
          'en',
          `Most invoicing apps charge $7–$39 a month. PaidQuick Pro is $5/month, or $39 for the whole year (no auto-renew). Free invoices stay free.\n\nGet a 14-day free trial with my link: ${link}`,
        ),
      es: (link) =>
        withFooter(
          'es',
          `La mayoría de las apps de facturas cobran $7–$39 al mes. PaidQuick Pro cuesta $5 al mes, o $39 por todo el año (no se renueva solo). Las facturas gratis siguen gratis.\n\nPrueba gratis 14 días con mi enlace: ${link}`,
        ),
    },
  },
  {
    id: 'post-4',
    kind: 'post',
    title: { en: 'Get the deposit first', es: 'Cobra el depósito primero' },
    caption: {
      en: (link) =>
        withFooter(
          'en',
          `Get the deposit before you buy materials 🧱 With PaidQuick my client approves the estimate online and pays the deposit, then it turns into the invoice. No more fronting the money.\n\nTry it free for 14 days with my link: ${link}`,
        ),
      es: (link) =>
        withFooter(
          'es',
          `Cobra el depósito antes de comprar materiales 🧱 Con PaidQuick mi cliente aprueba la cotización en línea y paga el depósito, y después se convierte en la factura. Ya no pongo el dinero de mi bolsillo.\n\nPruébalo gratis 14 días con mi enlace: ${link}`,
        ),
    },
  },
  {
    id: 'post-5',
    kind: 'post',
    title: { en: 'English or Spanish invoices', es: 'Facturas en inglés o español' },
    caption: {
      en: (link) =>
        withFooter(
          'en',
          `Invoices in English or Spanish 🇺🇸🇲🇽 PaidQuick lets me send each client an invoice in their language. Free to start, no signup.\n\nTry it with my link (14-day free Pro trial): ${link}`,
        ),
      es: (link) =>
        withFooter(
          'es',
          `Facturas en inglés o español 🇺🇸🇲🇽 Con PaidQuick le mando a cada cliente la factura en su idioma. Gratis para empezar, sin registro.\n\nPruébalo con mi enlace (14 días gratis de Pro): ${link}`,
        ),
    },
  },
];

export function socialKitMediaPath(
  item: Pick<SocialKitItem, 'id' | 'kind'>,
  language: SocialKitLanguage,
): string {
  return `/social-kit/${item.id}-${language}.${item.kind === 'reel' ? 'mp4' : 'jpg'}`;
}

export function socialKitPosterPath(item: Pick<SocialKitItem, 'id'>, language: SocialKitLanguage) {
  return `/social-kit/${item.id}-${language}.jpg`;
}

export function socialKitCaption(
  item: SocialKitItem,
  language: SocialKitLanguage,
  link: string,
): string {
  return item.caption[language](link);
}
