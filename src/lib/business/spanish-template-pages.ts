// @polsia:user-owned — Spanish versions of the trade invoice and estimate template pages.
//
// Each Spanish page maps to its English twin (`enSlug`) for hreflang alternates. Content is a
// translation of src/lib/business/invoice-template-pages.ts and estimate-template-pages.ts;
// sample amounts are formatting examples only, exactly as on the English pages.
import type { EstimateTemplateSlug } from '@/lib/business/estimate-template-pages';
import type {
  InvoiceTemplatePage,
  InvoiceTemplateSlug,
} from '@/lib/business/invoice-template-pages';

export type SpanishTradeSlug =
  | 'cuidado-de-cesped'
  | 'limpieza'
  | 'pintura'
  | 'lavado-a-presion'
  | 'handyman'
  | 'jardineria'
  | 'techos'
  | 'aire-acondicionado'
  | 'plomeria'
  | 'retiro-de-basura'
  | 'limpieza-de-piscinas'
  | 'detallado-de-autos'
  | 'electricista'
  | 'contratista-general'
  | 'servicio-de-arboles'
  | 'pisos'
  | 'mudanzas'
  | 'control-de-plagas'
  | 'carpinteria'
  | 'cercas'
  | 'drywall'
  | 'reparacion-de-electrodomesticos'
  | 'fotografia'
  | 'peluqueria-canina';

export type SpanishInvoiceTemplatePage = {
  slug: SpanishTradeSlug;
  enSlug: InvoiceTemplateSlug;
  trade: string;
  title: string;
  description: string;
  intro: string;
  details: string[];
  lineItems: { label: string; example: string }[];
  terms: string;
  faq: { question: string; answer: string }[];
  relatedTrades?: SpanishTradeSlug[];
  priceContext?: string;
  /** H1 visible. Por defecto, el título sin la marca. */
  h1?: string;
  /** Resumen corto en la parte de arriba; `intro` sigue en el cuerpo del artículo. */
  lead?: string;
  /** Secciones opcionales de la página mejorada (igual que la versión en inglés). Solo se muestran si existen. */
  whatToInclude?: InvoiceTemplatePage['whatToInclude'];
  workedExample?: InvoiceTemplatePage['workedExample'];
  depositTips?: InvoiceTemplatePage['depositTips'];
  changeOrderTips?: InvoiceTemplatePage['changeOrderTips'];
};

export type SpanishEstimateTemplatePage = {
  slug: SpanishTradeSlug;
  enSlug: EstimateTemplateSlug;
  trade: string;
  title: string;
  description: string;
  intro: string;
  items: { label: string; example: string }[];
  scope: string;
};

const NO_FEES =
  'PaidQuick no agrega ningún cargo a esta herramienta gratis de facturas; el proveedor de pagos que elijas puede tener sus propias condiciones o cargos.';

const OWN_METHODS =
  'Pon tus instrucciones de Venmo, Cash App, PayPal o Zelle solo si aceptas ese método de pago.';

export const spanishInvoiceTemplatePages: Record<SpanishTradeSlug, SpanishInvoiceTemplatePage> = {
  'cuidado-de-cesped': {
    slug: 'cuidado-de-cesped',
    enSlug: 'lawn-care',
    trade: 'Cuidado de césped',
    title: 'Plantilla de factura para cuidado de césped gratis | PaidQuick',
    description:
      'Haz una factura clara para cuidado de césped con detalles del servicio, artículos de muestra, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de cuidado de césped debe hacer fácil revisar el mantenimiento recurrente y los trabajos de una sola vez. Pon la dirección de la propiedad cerca del inicio y luego la fecha de la visita o el periodo que cobras. Desglosa el corte, el orillado, la poda, la limpieza, el trabajo de temporada, los materiales y los extras aprobados en lugar de juntar todo en un solo total. Incluye el nombre de tu negocio, tus datos de contacto, el nombre del cliente, el número de factura, la fecha de emisión, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total a pagar.',
    details: [
      'Para rutas recurrentes, di exactamente qué visitas cubre la factura y cada cuánto está programado el servicio. Para un trabajo de una sola vez, describe lo que hiciste y el área de la propiedad para que el cliente lo relacione con el trabajo.',
      'Si pusiste mulch, fertilizante, plantas, retiro de desechos u otros materiales, anota cada material y su cantidad por separado. Anota en las notas los cambios por lluvia o los trabajos extra que el cliente aprobó.',
    ],
    lineItems: [
      { label: 'Corte de césped cada dos semanas', example: '2 visitas × $55.00 = $110.00' },
      { label: 'Poda de arbustos', example: '1 servicio × $85.00 = $85.00' },
      { label: 'Instalación de mulch', example: '4 yardas cúbicas × $48.00 = $192.00' },
      { label: 'Retiro de desechos verdes', example: '1 carga × $35.00 = $35.00' },
    ],
    terms: `Elige condiciones de pago que coincidan con tu acuerdo, como pago al recibir, Net 7 o Net 15, y pon la fecha de vencimiento real en la factura. Indica cómo te puede pagar el cliente y qué referencia debe incluir. Si un cliente recurrente tiene un acuerdo de pago fijo, repite el periodo de servicio y la fecha de vencimiento en cada factura. ${NO_FEES}`,
    faq: [
      {
        question: '¿La factura de cuidado de césped debe llevar la dirección de la propiedad?',
        answer:
          'Sí. Poner la dirección del servicio o el nombre de la propiedad ayuda al cliente a reconocer el trabajo, sobre todo si maneja más de una propiedad.',
      },
      {
        question: '¿Puedo facturar el mantenimiento recurrente del césped?',
        answer:
          'Sí. Anota las fechas o visitas que cubre, la frecuencia acordada y los extras aprobados para que el cobro recurrente sea fácil de verificar. Con la factura gratis haces una factura nueva cada periodo; con PaidQuick Pro puedes programar facturas recurrentes semanales, mensuales o con otro calendario.',
      },
      {
        question: '¿Cobro por visita o por mes?',
        answer:
          'Las dos formas sirven si la factura coincide con lo que acordaron. Por visita: pon la fecha de cada corte. Por mes: pon el mes y cuántas visitas incluye, para que el cliente lo compare con su calendario.',
      },
      {
        question: '¿Qué hago si no pude cortar por la lluvia?',
        answer:
          'Cobra solo las visitas que hiciste, o anota la fecha de reposición si la cambiaste. Las líneas de la factura gratis no pueden ser negativas, así que deja fuera la visita que no hiciste en vez de agregar una línea de crédito, y explícalo en las notas.',
      },
      {
        question: '¿Qué hago si el cliente pide trabajo extra ese día?',
        answer:
          'Antes de hacerlo, acuerda con el cliente el trabajo extra y su precio, aunque sea por mensaje. Luego ponlo en su propia línea como extra aprobado, con la fecha. Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización y el cliente la aprueba desde un enlace.',
      },
      {
        question: '¿La plantilla de factura de cuidado de césped es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de cuidado de césped que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
  },
  limpieza: {
    slug: 'limpieza',
    enSlug: 'cleaning',
    trade: 'Limpieza',
    title: 'Plantilla de factura de limpieza de casas gratis | PaidQuick',
    h1: 'Plantilla de factura de limpieza de casas gratis',
    lead: 'Cobra una limpieza de casa, de mudanza o de oficina con la dirección, la fecha, los cuartos y los extras en una sola factura, pon cómo te paga el cliente y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de limpieza de casas gratis: qué incluir, un ejemplo de limpieza profunda de mudanza de $340, consejos de depósito y trabajo extra, y la herramienta gratis. Sin registro.',
    intro:
      'Una factura de limpieza es más clara cuando relaciona el monto con una propiedad, una fecha de servicio y un alcance de trabajo específicos. Empieza con los datos de tu negocio y del cliente, el número de factura, la fecha de emisión, la dirección del servicio y la fecha o el periodo que cubre. Luego desglosa la limpieza regular, la limpieza profunda, la limpieza de mudanza, los cuartos adicionales, los productos y los extras aprobados. Una descripción corta como “limpieza profunda de cocina” le da al cliente más contexto que una sola línea que diga “limpieza”.',
    details: [
      'Para clientes recurrentes, residenciales o comerciales, muestra cada visita o periodo y anota la frecuencia del servicio. Si el precio cambia por los pies cuadrados, el número de cuartos o el estado de la propiedad, menciona en las notas la base acordada.',
      'Separa la mano de obra de los productos cuando esa diferencia importe. Anota pedidos especiales, como limpiar dentro del horno, ventanas por dentro o cambio de sábanas, solo cuando el cliente los pidió o los aprobó.',
    ],
    lineItems: [
      {
        label: 'Limpieza profunda de mudanza, 3 cuartos / 2 baños (casa vacía)',
        example: '1 servicio × $250.00 = $250.00',
      },
      { label: 'Extra: dentro del horno', example: '1 extra × $35.00 = $35.00' },
      { label: 'Extra: dentro del refrigerador', example: '1 extra × $35.00 = $35.00' },
      {
        label: 'Marcos y rieles de ventanas por dentro',
        example: '1 extra × $20.00 = $20.00',
      },
    ],
    terms: `Usa la condición de pago que acordaste con el cliente —pago al recibir para una limpieza de una sola vez, o Net 7 o Net 15 para una cuenta recurrente— y muestra la fecha de vencimiento. Incluye los métodos de pago que aceptas y cualquier aviso de pago tardío que ya esté en tu acuerdo. ${NO_FEES}`,
    faq: [
      {
        question: '¿Qué debe describir una factura de limpieza?',
        answer:
          'La propiedad o dirección del servicio, la fecha, el tipo de limpieza y los extras o productos que cambiaron el total.',
      },
      {
        question: '¿Los productos deben ir en líneas separadas?',
        answer:
          'Pueden ir aparte. Separar los productos acordados hace la factura más fácil de revisar, sobre todo en limpieza comercial o especializada.',
      },
      {
        question: '¿Cómo facturo a un cliente de limpieza recurrente?',
        answer:
          'Haz una factura por visita o por periodo y anota las fechas de las visitas que cubre, para que el cliente la compare con su calendario. Con la factura gratis haces una factura nueva cada vez; con PaidQuick Pro puedes programar facturas recurrentes semanales, mensuales o con otro calendario.',
      },
      {
        question: '¿Qué hago si la casa estaba más sucia de lo que cotizamos?',
        answer:
          'Avísale al cliente antes de hacer el trabajo extra y acuerden el precio, aunque sea por mensaje. Luego ponlo en su propia línea, por ejemplo "Extra aprobado: grasa pesada en la cocina", en vez de subir el precio de la limpieza principal después.',
      },
      {
        question: '¿Puedo cobrar si no pude entrar a la casa?',
        answer:
          'Solo si tu acuerdo o tus condiciones de reserva lo dicen. Si es así, ponlo en su propia línea con la fecha y una nota corta, como "Cargo por no poder entrar según condiciones de reserva (12 nov)".',
      },
      {
        question: '¿La plantilla de factura de limpieza es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de limpieza que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    whatToInclude: {
      heading: 'Qué poner en una factura de limpieza de casas',
      items: [
        {
          label: 'Tu negocio y el cliente',
          body: 'Nombre del negocio, teléfono o correo, el nombre del cliente y la dirección que limpiaste. Si trabajas para un administrador de propiedades con varias unidades, pon también el número de la unidad.',
        },
        {
          label: 'Número de factura y fechas',
          body: 'Un número de factura, la fecha de emisión, la fecha o las fechas de la limpieza y la fecha de vencimiento escrita como fecha de calendario.',
        },
        {
          label: 'Tipo de limpieza y tamaño',
          body: 'Regular, profunda, de mudanza (entrada o salida) o después de construcción, y el tamaño con el que calculaste el precio, como 3 cuartos / 2 baños o los pies cuadrados.',
        },
        {
          label: 'Extras en su propia línea',
          body: 'Dentro del horno, dentro del refrigerador, ventanas por dentro, zócalos, ropa o garaje. Los extras en líneas separadas explican por qué el total es más alto que el precio base.',
        },
        {
          label: 'Productos y trabajo extra',
          body: 'Productos especiales que el cliente pidió y extras aprobados (suciedad pesada, pelo de mascota), cada uno con una nota corta y la fecha en que se acordó.',
        },
        {
          label: 'Pagos y cómo pagarte',
          body: 'Cualquier depósito ya pagado, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: una limpieza profunda de mudanza de $340',
      intro:
        'Trabajo de ejemplo: un negocio de limpieza hace una limpieza profunda de mudanza en una casa vacía de 3 cuartos y 2 baños, con el horno y el refrigerador limpios por dentro. No se cobró depósito.',
      lines: [
        {
          description: 'Limpieza profunda de mudanza, 3 cuartos / 2 baños (casa vacía)',
          quantity: '1',
          rate: '$250.00',
          amount: '$250.00',
        },
        {
          description: 'Extra: dentro del horno',
          quantity: '1',
          rate: '$35.00',
          amount: '$35.00',
        },
        {
          description: 'Extra: dentro del refrigerador',
          quantity: '1',
          rate: '$35.00',
          amount: '$35.00',
        },
        {
          description: 'Marcos y rieles de ventanas por dentro',
          quantity: '1',
          rate: '$20.00',
          amount: '$20.00',
        },
      ],
      total: '$340.00',
      notes:
        'Limpieza profunda de mudanza terminada el 14 de noviembre. Total a pagar: $340.00 antes de la fecha de vencimiento. Paga por Zelle o Cash App (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa el trabajo y los precios que acordaste con tu cliente.',
        'Escribir el tamaño de la casa en la línea principal muestra qué cubre el precio base, para que los extras no parezcan cargos sorpresa.',
        'Si el cliente es dueño o administrador de propiedades, agrega la dirección de la unidad y la fecha de mudanza para que lo relacione con el expediente del inquilino.',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito para trabajos de limpieza',
      paragraphs: [
        'La limpieza regular de casas normalmente se paga después de cada visita. Un depósito tiene más sentido en trabajos grandes de una sola vez, como limpiezas de mudanza, después de construcción o la primera limpieza profunda, cuando apartas varias horas o llevas a otra persona: un depósito de reserva aparta el horario y te protege si el cliente cancela tarde.',
        'Escribe el monto del depósito, lo que cubre y tus condiciones de cancelación o de no poder entrar cuando el cliente reserva, antes del día de la limpieza.',
        'En la factura gratis no hay campo de depósito y las líneas no pueden ser negativas: escribe en las notas de pago el total del trabajo, el depósito recibido (con la fecha y el método de pago) y el saldo pendiente, y cobra la línea por el saldo.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace; cuando confirmas el depósito, pasa a la factura y el saldo ya aparece calculado.',
      ],
    },
    changeOrderTips: {
      heading: 'Trabajo extra: más suciedad, cuartos agregados, extras el mismo día',
      paragraphs: [
        'Los trabajos de limpieza cambian en la puerta: la casa está más sucia de lo que mostraban las fotos, el cliente agrega el garaje o el interior de los gabinetes, o hay pelo de mascota por todos lados. Antes de hacer el trabajo extra, dile al cliente qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Extra aprobado (14 nov): gabinetes de cocina por dentro", en vez de subir el precio de la limpieza principal.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
  },
  pintura: {
    slug: 'pintura',
    enSlug: 'painting',
    trade: 'Pintura',
    title: 'Plantilla de factura de pintura gratis | PaidQuick',
    description:
      'Haz una factura de pintura detallada con el alcance, los cuartos, artículos de muestra, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de pintura debe ayudar al cliente a relacionar el monto final con el alcance acordado. Incluye el nombre de tu negocio y tus datos de contacto, el cliente y la dirección del proyecto, el número de factura, la fecha de emisión, la fecha de vencimiento y la referencia de la cotización si usas una. Describe las superficies o cuartos terminados, el acabado o las manos de pintura, la preparación, los materiales y los cambios aprobados. Si cobras por etapas, identifica la etapa para que la factura no se confunda con un depósito, un pago parcial o el saldo final.',
    details: [
      'Desglosa la preparación —resanar, lijar, sellar, aplicar primer, cubrir o proteger muebles— cuando sea parte del alcance acordado. Anota la pintura y los materiales por separado cuando el cliente necesite un registro de lo que pusiste.',
      'En un proyecto de varios cuartos o exterior, usa una línea por cuarto, fachada o etapa. Incluye cantidades como cuartos, pies cuadrados, puertas u horas solo cuando ayuden a entender el cálculo.',
    ],
    lineItems: [
      { label: 'Preparación y pintura de la sala', example: '1 cuarto × $720.00 = $720.00' },
      { label: 'Puertas interiores', example: '5 puertas × $85.00 = $425.00' },
      { label: 'Preparación de molduras exteriores', example: '1 etapa × $480.00 = $480.00' },
      { label: 'Primer y pintura', example: '1 asignación × $260.00 = $260.00' },
    ],
    terms: `Haz que la factura coincida con el acuerdo del proyecto: un depósito, una etapa o el saldo final deben decirlo claramente. Agrega la fecha de vencimiento, los métodos de pago y una nota corta sobre la etapa que cubre. Si se aprobaron cambios, menciona la orden de cambio en lugar de esconderla en el total. ${NO_FEES}`,
    faq: [
      {
        question: '¿La factura de pintura debe incluir la preparación?',
        answer:
          'Sí. Poner la preparación por separado muestra lo que incluiste y ayuda al cliente a entender el trabajo detrás del acabado.',
      },
      {
        question: '¿Cómo facturo un proyecto de pintura por etapas?',
        answer:
          'Marca cada factura como depósito, avance o saldo final e indica los cuartos, superficies o etapa que cubre.',
      },
      {
        question: '¿Pongo la pintura y los materiales en una línea aparte?',
        answer:
          'Sí. Una línea de materiales aparte le muestra al cliente cuánto costaron la pintura, el primer, el sellador y la cinta, separado de tu mano de obra, y dice si el monto es una asignación o lo que realmente gastaste.',
      },
      {
        question: '¿Cómo muestro un depósito en una factura gratis de pintura?',
        answer:
          'La factura gratis no tiene campo de depósito y las líneas no pueden ser negativas. Cobra una sola línea por el saldo, por ejemplo "Pintura interior, saldo después de depósito de $600", pon los cuartos en las notas y escribe el total del trabajo, el depósito con su fecha y método, y el saldo pendiente. Las solicitudes de depósito y el control de pagos que calcula el saldo por ti son parte de PaidQuick Pro.',
      },
      {
        question: '¿Qué hago si el cliente cambia un color o agrega un cuarto?',
        answer:
          'Antes de hacer el trabajo, acuerda con el cliente el cambio y su precio, mejor por escrito. Luego ponlo en su propia línea como cambio aprobado, con la fecha. Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización y el cliente la aprueba desde un enlace.',
      },
      {
        question: '¿La plantilla de factura de pintura es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de pintura que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
  },
  'lavado-a-presion': {
    slug: 'lavado-a-presion',
    enSlug: 'pressure-washing',
    trade: 'Lavado a presión',
    title: 'Plantilla de factura de lavado a presión gratis | PaidQuick',
    description:
      'Haz una factura de lavado a presión con las áreas del servicio, artículos de muestra, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de lavado a presión debe nombrar la propiedad, la fecha del servicio y las áreas que limpiaste para que el cliente confirme lo que se hizo. Agrega los datos de tu negocio y del cliente, el número de factura, la fecha de emisión, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total. Usa líneas separadas para el driveway, las banquetas, el patio, la terraza, la cerca, el exterior de la casa u otras superficies. Si el precio depende de los pies cuadrados, los pies lineales, un cobro mínimo o el acceso, dilo en la descripción o en las notas.',
    details: [
      'Anota las áreas del servicio y la preparación acordada, como mover muebles ligeros o enjuagar una sección específica. Si incluiste un tratamiento, detergente, quitamanchas o sellador, ponlo aparte para que la factura diga más que solo “lavado a presión”.',
      'En trabajos comerciales, incluye el contacto del lugar o la orden de compra si existe. En trabajos residenciales, la dirección y una descripción corta de las superficies suelen ser suficientes.',
    ],
    lineItems: [
      { label: 'Limpieza del driveway', example: '1 servicio × $180.00 = $180.00' },
      { label: 'Limpieza de patio y banqueta', example: '1 servicio × $145.00 = $145.00' },
      { label: 'Lavado del exterior de la casa', example: '1 servicio × $310.00 = $310.00' },
      { label: 'Tratamiento contra algas', example: '1 tratamiento × $65.00 = $65.00' },
    ],
    terms: `Para un trabajo de una sola vez, el pago al recibir o un plazo corto acordado mantienen la factura sencilla. Para administradores de propiedades o clientes comerciales, usa el plazo Net de tu acuerdo e incluye la fecha de vencimiento real. Muestra los métodos de pago que aceptas y la referencia que debe usar el cliente. ${NO_FEES}`,
    faq: [
      {
        question: '¿Qué superficies debe incluir una factura de lavado a presión?',
        answer:
          'Anota cada área que limpiaste —driveway, patio, exterior de la casa, terraza o cerca— para que el cliente compare la factura con el trabajo terminado.',
      },
      {
        question: '¿Puedo incluir tratamientos en la misma factura?',
        answer:
          'Sí. Pon los tratamientos de detergente, manchas, algas o sellador como artículos aparte, con una descripción sencilla.',
      },
    ],
  },
  handyman: {
    slug: 'handyman',
    enSlug: 'handyman',
    trade: 'Handyman y reparaciones',
    title: 'Plantilla de factura para handyman gratis | PaidQuick',
    description:
      'Haz una factura de handyman con descripciones claras de cada reparación, rangos de precio de ejemplo en Florida, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de handyman es más fácil de revisar cuando cada reparación está ligada a un cuarto, un accesorio o una orden de trabajo. Anota la fecha de la visita y la dirección, y separa la mano de obra, las piezas y el trabajo adicional aprobado. Una nota corta sobre la reparación ayuda al dueño o al administrador a compararla con lo que pidió.',
    details: [
      'Para una lista de pendientes, pon cada tarea en su propia línea en lugar de juntar reparaciones distintas. Describe lo que reparaste, las unidades u horas y los materiales que pusiste. No incluyas trabajos fuera de tu licencia o del alcance acordado.',
      'Si el cliente aprueba trabajo adicional durante la visita, márcalo como extra aprobado y anota cuándo lo autorizó. Agrega el número de factura, la fecha de emisión, la fecha de vencimiento, el subtotal, el impuesto si aplica y el total.',
    ],
    lineItems: [
      { label: 'Visita para reparación menor', example: 'Rango de ejemplo: 1 visita × $125–$250' },
      { label: 'Parche de drywall y retoque', example: 'Rango de ejemplo: 1 área × $150–$350' },
      {
        label: 'Ajuste de herrajes de puertas o gabinetes',
        example: 'Rango de ejemplo: 1 tarea × $75–$180',
      },
      {
        label: 'Piezas y tornillería',
        example: 'Rango de ejemplo: 1 asignación de materiales × $15–$60',
      },
    ],
    terms: `Para una reparación de una sola vez, indica si el saldo se paga al terminar la visita o en la fecha que acordaron. Si cobras a Net 7, muestra la fecha de vencimiento. ${OWN_METHODS} Separa las piezas de la mano de obra cuando ayude a explicar el total.`,
    faq: [
      {
        question: '¿La factura de handyman debe poner cada reparación aparte?',
        answer:
          'Sí. Una línea por cada reparación aprobada hace más fácil comparar la visita con la lista de pendientes.',
      },
      {
        question: '¿Cómo pongo las piezas?',
        answer:
          'Describe la pieza o usa una línea de materiales, e indica si el monto es una asignación o el cobro real acordado.',
      },
      {
        question: '¿Pongo la mano de obra y los materiales en líneas separadas?',
        answer:
          'Sí. Así el cliente ve cuánto costaron las piezas y cuánto tu trabajo, y es más fácil explicar un depósito para materiales o un cambio de precio después.',
      },
      {
        question: '¿Cómo muestro un depósito en una factura gratis de handyman?',
        answer:
          'La factura gratis no tiene campo de depósito y las líneas no pueden ser negativas. Pon el saldo en la línea, por ejemplo "Cambio de mueble de baño, saldo después de depósito de $300", y escribe en las notas el total del trabajo, el depósito con su fecha y método, y el saldo pendiente. Las solicitudes de depósito y el control de pagos que actualiza el saldo por ti son parte de PaidQuick Pro.',
      },
      {
        question: '¿Qué hago si el cliente agrega trabajo durante el trabajo?',
        answer:
          'Antes de hacerlo, acuerda con el cliente el trabajo extra y su precio. Luego ponlo en su propia línea como extra aprobado, con la fecha. Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización y el cliente la aprueba desde un enlace.',
      },
      {
        question: '¿La plantilla de factura de handyman es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de handyman que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['plomeria', 'pintura'],
    priceContext:
      'Ejemplos ilustrativos de Florida. La mano de obra local, el acceso, el alcance de la reparación, los materiales y los requisitos de licencia cambian el precio final; usa tus propios precios acordados.',
  },
  jardineria: {
    slug: 'jardineria',
    enSlug: 'landscaping',
    trade: 'Jardinería y paisajismo',
    title: 'Plantilla de factura de jardinería gratis | PaidQuick',
    description:
      'Plantilla de factura de jardinería gratis: qué poner, líneas de ejemplo con plantas, mulch y borde, cómo mostrar un depósito y la herramienta gratis de PaidQuick. Sin registrarte.',
    intro:
      'Una factura de jardinería debe mostrar qué áreas atendiste y si fue mantenimiento recurrente o un proyecto de una sola vez. Incluye la dirección de la propiedad, la fecha del servicio y el periodo que cobras, y separa el cuidado de rutina de la siembra, el mulch, el orillado o la limpieza. Así cada visita y cada extra aprobado son fáciles de identificar.',
    details: [
      'En un proyecto, describe la jardinera, el área de siembra u otro lugar, y anota por separado las cantidades de plantas, mulch, tierra y retiro de desechos cuando sea útil. En una ruta, muestra las fechas o el número de visitas que incluye la factura.',
      'Anota en la descripción los cambios por clima o los cambios que aprobó el cliente. Incluye los datos de tu negocio y del cliente, el número de factura, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total.',
    ],
    lineItems: [
      {
        label: 'Limpieza de jardineras y retiro de plantas viejas (mano de obra)',
        example: '1 trabajo × $420.00 = $420.00',
      },
      { label: 'Arbustos de 3 galones, plantados', example: '12 plantas × $30.00 = $360.00' },
      { label: 'Mulch, entregado y esparcido', example: '6 yardas cúbicas × $55.00 = $330.00' },
      { label: 'Borde de jardinera instalado', example: '60 pies × $5.00 = $300.00' },
      { label: 'Retiro de escombros', example: '1 carga × $90.00 = $90.00' },
    ],
    terms: `Para mantenimiento de rutina, indica las fechas del servicio y si el pago vence después de cada visita o al final del periodo. Para un proyecto de una sola vez, usa las etapas y fechas de vencimiento de tu acuerdo por escrito. ${OWN_METHODS}`,
    faq: [
      {
        question: '¿Qué debe incluir una factura de jardinería?',
        answer:
          'La propiedad, las fechas o el periodo, las áreas de trabajo, la frecuencia del servicio, los extras aprobados y los materiales que cobras aparte.',
      },
      {
        question: '¿Cómo facturo una ruta de mantenimiento recurrente?',
        answer:
          'Anota las fechas o el número de visitas que cubre, la frecuencia acordada y el trabajo adicional aprobado durante el periodo. Con la factura gratis haces una factura nueva cada periodo; con PaidQuick Pro puedes programar facturas recurrentes semanales, mensuales o con tu propio calendario.',
      },
      {
        question: '¿Pongo las plantas y el mulch aparte de la mano de obra?',
        answer:
          'Normalmente sí. Los materiales en su propia línea con la cantidad (12 arbustos, 6 yardas cúbicas de mulch) le muestran al cliente lo que pagó y facilitan compararlo con la cotización. Si acordaron un precio fijo por todo el proyecto, una sola línea está bien; describe el alcance.',
      },
      {
        question: '¿Cómo muestro un depósito que el cliente ya pagó?',
        answer:
          'Las líneas de la factura gratis no pueden ser negativas, así que cobra el saldo en una línea (por ejemplo "Renovación de jardineras, saldo después del depósito de $500") y escribe la cuenta completa en las notas: total del trabajo, depósito recibido y saldo pendiente. Con PaidQuick Pro, el depósito que confirmas en la cotización pasa a la factura y el saldo se calcula solo.',
      },
      {
        question: '¿Qué hago si el cliente pide más plantas o otra jardinera?',
        answer:
          'Antes de hacer el trabajo extra, dile qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea por mensaje. Luego ponlo en su propia línea con la fecha, como "Cambio aprobado (18 nov): jardinera lateral". Con PaidQuick Pro puedes enviar una orden de cambio que el cliente aprueba desde un enlace.',
      },
      {
        question: '¿La plantilla de factura de jardinería es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de jardinería que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['cuidado-de-cesped', 'limpieza-de-piscinas'],
    priceContext:
      'Precios de ejemplo solamente. El tamaño del jardín, el acceso, la temporada, el tamaño de las plantas, los materiales y la ciudad cambian el precio; usa tus propios precios acordados en una factura real.',
  },
  techos: {
    slug: 'techos',
    enSlug: 'roofing',
    trade: 'Techos',
    title: 'Plantilla de factura de techos gratis | PaidQuick',
    description:
      'Haz una factura de techos con los datos de la propiedad y del área de trabajo, rangos de precio de ejemplo en Florida, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de techos debe identificar la propiedad, el área del techo y la etapa de reparación o instalación que cubre. Menciona la cotización firmada o la orden de cambio, describe los materiales y la mano de obra, y distingue entre una inspección, una reparación y una factura de avance. Los artículos claros ayudan al cliente a relacionar el cobro con el alcance documentado.',
    details: [
      'Para una reparación, describe el área afectada y la reparación específica sin dar a entender que una inspección garantiza el desempeño futuro. En un proyecto grande, marca cada factura como el depósito, el avance o el saldo final acordado.',
      'Anota por separado las cantidades de material y el retiro de desechos cuando sean parte del alcance acordado. Incluye la dirección del trabajo, el número de factura, la fecha de emisión, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total.',
    ],
    lineItems: [
      {
        label: 'Visita de inspección del techo',
        example: 'Rango de ejemplo: 1 visita × $125–$300',
      },
      { label: 'Reparación menor de tejas', example: 'Rango de ejemplo: 1 área × $250–$800' },
      {
        label: 'Reparación de tapajuntas (flashing)',
        example: 'Rango de ejemplo: 1 área × $300–$900',
      },
      { label: 'Retiro y desecho de escombros', example: 'Rango de ejemplo: 1 carga × $75–$250' },
    ],
    terms: `Usa el calendario de depósito, avances y pago final del contrato firmado, e indica la etapa que cubre esta factura. Pon la fecha de vencimiento acordada. ${OWN_METHODS} No uses un monto de ejemplo como cotización del proyecto.`,
    faq: [
      {
        question: '¿La factura de techos debe mencionar la cotización?',
        answer:
          'Sí. Incluye la referencia de la cotización, la orden de trabajo o la orden de cambio para relacionar la etapa cobrada con el alcance aprobado.',
      },
      {
        question: '¿Cómo describo una factura de avance?',
        answer:
          'Nombra la etapa, el área de trabajo y los materiales que cubre, y muestra el saldo y la siguiente fecha de vencimiento de tu acuerdo.',
      },
    ],
    relatedTrades: ['aire-acondicionado', 'handyman'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El tipo de techo, el acceso, los daños por tormenta, los materiales, los permisos y el alcance pueden cambiar mucho el precio; usa tus propios precios acordados.',
  },
  'aire-acondicionado': {
    slug: 'aire-acondicionado',
    enSlug: 'hvac',
    trade: 'Aire acondicionado y calefacción (HVAC)',
    title: 'Plantilla de factura de aire acondicionado (HVAC) gratis | PaidQuick',
    description:
      'Haz una factura de servicio de HVAC con los datos del equipo y del trabajo, rangos de precio de ejemplo en Florida, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de HVAC es más clara cuando identifica el sistema que atendiste y el motivo de la visita. Incluye la dirección del servicio, la referencia del equipo o sistema, la fecha de la visita y el trabajo realizado. Separa la visita de diagnóstico de la mano de obra de reparación aprobada, las piezas de reemplazo y el mantenimiento para que el cliente entienda el cobro.',
    details: [
      'Para mantenimiento recurrente, nombra la visita y el sistema que cubre. Para una reparación, describe el problema reportado, el trabajo hecho y las piezas instaladas sin prometer un resultado futuro. Agrega el número de orden de trabajo si el cliente o el administrador te dio uno.',
      'Muestra el número de factura, las fechas de emisión y vencimiento, la mano de obra, las piezas, el subtotal, el impuesto que aplique y el total. Si el cliente rechazó una reparación, no la incluyas como trabajo hecho.',
    ],
    lineItems: [
      {
        label: 'Mantenimiento de A/C de un sistema',
        example: 'Rango de ejemplo: 1 visita × $100–$250',
      },
      {
        label: 'Servicio de la línea de drenaje',
        example: 'Rango de ejemplo: 1 servicio × $125–$300',
      },
      {
        label: 'Mano de obra para cambio de termostato',
        example: 'Rango de ejemplo: 1 tarea × $90–$325',
      },
      { label: 'Filtro de reemplazo', example: 'Rango de ejemplo: 1 filtro × $15–$65' },
    ],
    terms: `Para una visita de servicio terminada, indica si el saldo se paga al terminar o en otra fecha acordada con el cliente. Anota por separado el diagnóstico, la reparación aprobada y las piezas. ${OWN_METHODS} Usa la fecha de vencimiento de tu acuerdo de servicio.`,
    faq: [
      {
        question: '¿Qué datos del equipo van en una factura de HVAC?',
        answer:
          'Identifica el sistema o equipo que atendiste e incluye la fecha de la visita, el tipo de servicio y las piezas o reparaciones aprobadas.',
      },
      {
        question: '¿El diagnóstico y la reparación deben ir en líneas separadas?',
        answer:
          'Las líneas separadas ayudan a distinguir la visita de servicio del trabajo de reparación y las piezas que aprobó el cliente.',
      },
    ],
    relatedTrades: ['plomeria', 'techos'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El tamaño del sistema, el estado del equipo, las piezas, el acceso y la zona de servicio afectan el precio real; usa tus propios precios acordados.',
  },
  plomeria: {
    slug: 'plomeria',
    enSlug: 'plumbing',
    trade: 'Plomería',
    title: 'Plantilla de factura de plomería gratis | PaidQuick',
    description:
      'Haz una factura de plomería con los datos del accesorio y la reparación, rangos de precio de ejemplo en Florida, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de plomería debe decirle al cliente qué accesorio o tubería atendiste y qué trabajo hiciste. Anota la fecha de la visita y la dirección, y separa el diagnóstico, la mano de obra, las piezas de reemplazo y el trabajo adicional aprobado. Si el trabajo cubrió más de un problema, usa una línea para cada uno para que el total sea fácil de revisar.',
    details: [
      'En un reemplazo, identifica el accesorio o la pieza y si el cliente lo compró. Describe el acceso o el trabajo adicional solo cuando fue parte del alcance aprobado. Una nota en palabras sencillas sirve más que un código de servicio sin explicación.',
      'Incluye la referencia de la orden de trabajo si existe, el número de factura, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total. Mantén cualquier garantía o servicio futuro igual a lo que dice tu acuerdo real.',
    ],
    lineItems: [
      {
        label: 'Visita de servicio y diagnóstico',
        example: 'Rango de ejemplo: 1 visita × $75–$175',
      },
      { label: 'Destape básico de drenaje', example: 'Rango de ejemplo: 1 drenaje × $125–$450' },
      {
        label: 'Mano de obra para cambio de llave o accesorio',
        example: 'Rango de ejemplo: 1 accesorio × $150–$450',
      },
      {
        label: 'Piezas de reemplazo comunes',
        example: 'Rango de ejemplo: 1 línea de piezas × $20–$150',
      },
    ],
    terms: `Indica si el pago vence al terminar la reparación o en otra fecha acordada con el cliente. En trabajos de varias visitas, identifica la etapa del servicio y el saldo pendiente. ${OWN_METHODS} Mantén la fecha de vencimiento igual a tus condiciones por escrito.`,
    faq: [
      {
        question: '¿Cómo explica una reparación la factura de plomería?',
        answer:
          'Nombra el accesorio, drenaje o tubería, y anota el diagnóstico, la mano de obra aprobada y las piezas para que el cliente relacione el cobro con el trabajo.',
      },
      {
        question: '¿Los accesorios que compró el cliente deben aparecer en la factura?',
        answer:
          'Sí. Anota que el cliente compró el accesorio y pon la mano de obra de instalación u otro trabajo acordado por separado.',
      },
    ],
    relatedTrades: ['aire-acondicionado', 'handyman'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El problema, el acceso, las piezas, la urgencia y la zona de servicio pueden cambiar el precio real; usa tus propios precios acordados.',
  },
  'retiro-de-basura': {
    slug: 'retiro-de-basura',
    enSlug: 'junk-removal',
    trade: 'Retiro de basura y escombros',
    title: 'Plantilla de factura de retiro de basura gratis | PaidQuick',
    description:
      'Haz una factura de retiro de basura con los datos de la carga y del desecho, rangos de precio de ejemplo en Florida, condiciones claras y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de retiro de basura debe describir lo que recogiste y cómo calculaste el precio. Anota la dirección y la fecha de la recolección, e identifica el tamaño aproximado de la carga, los objetos grandes, la mano de obra y los cargos acordados de desecho o separación. Así el cliente relaciona el total con lo que se retiró.',
    details: [
      'Si el tamaño final de la carga cambia respecto a la cotización, describe el nuevo alcance y menciona la aprobación del cliente. Separa el manejo especial o restringido del acarreo normal cuando aplique a tu acuerdo.',
      'Incluye la referencia del trabajo, el número de factura, la fecha de emisión, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total. No pongas objetos que no aceptaste retirar ni servicios que no terminaste.',
    ],
    lineItems: [
      {
        label: 'Recolección pequeña o carga mínima',
        example: 'Rango de ejemplo: 1 recolección × $125–$250',
      },
      { label: 'Un cuarto de camión', example: 'Rango de ejemplo: 1 carga × $175–$350' },
      { label: 'Medio camión', example: 'Rango de ejemplo: 1 carga × $350–$650' },
      { label: 'Manejo de objetos grandes', example: 'Rango de ejemplo: 1 objeto × $35–$125' },
    ],
    terms: `Para una recolección de una sola vez, indica si el pago vence después de cargar o en otra fecha acordada por escrito. Si cambia el tamaño de la carga o el número de objetos, registra el cambio aprobado antes de cobrarlo. ${OWN_METHODS}`,
    faq: [
      {
        question: '¿Qué debe describir una factura de retiro de basura?',
        answer:
          'El lugar y la fecha de la recolección, la carga aproximada o los objetos aceptados, y cualquier línea acordada de manejo o desecho.',
      },
      {
        question: '¿Cómo facturo si cambia el tamaño de la carga?',
        answer:
          'Describe el nuevo tamaño de la carga y menciona en una línea aparte el precio o cambio de alcance que aprobó el cliente.',
      },
    ],
    relatedTrades: ['limpieza', 'jardineria'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El volumen, el acceso, el peso, el tipo de objeto y los requisitos de desecho afectan el precio real; usa tu propia cotización acordada.',
  },
  'limpieza-de-piscinas': {
    slug: 'limpieza-de-piscinas',
    enSlug: 'pool-cleaning',
    trade: 'Limpieza de piscinas',
    title: 'Plantilla de factura de limpieza de piscinas gratis | PaidQuick',
    description:
      'Haz una factura de limpieza de piscinas con los datos de las visitas y del servicio, rangos de precio de ejemplo en Florida, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de limpieza de piscinas debe dejar claro el periodo de servicio y la frecuencia de las visitas. Identifica la propiedad y las fechas que cubre, y separa la limpieza de rutina del servicio de filtro, los químicos o una reparación aprobada por el cliente. En una ruta, muestra el número de visitas del periodo.',
    details: [
      'Indica qué incluyó el servicio de rutina —recoger hojas, cepillar, aspirar, limpiar canastas o probar el agua— solo cuando esas tareas son parte de tu acuerdo. Anota los químicos o el trabajo de equipo aparte cuando se cobran como extra.',
      'Incluye el número de factura, la fecha de vencimiento, la referencia de la propiedad, el periodo de servicio, el subtotal, el impuesto que aplique y el total. Anota las visitas que se saltaron o se cambiaron para que la factura coincida con el registro.',
    ],
    lineItems: [
      { label: 'Visita semanal de mantenimiento', example: 'Rango de ejemplo: 1 visita × $30–$65' },
      {
        label: 'Servicio mensual de cuatro visitas',
        example: 'Rango de ejemplo: 4 visitas × $120–$260',
      },
      { label: 'Limpieza de filtro', example: 'Rango de ejemplo: 1 servicio × $125–$275' },
      {
        label: 'Químicos adicionales',
        example: 'Rango de ejemplo: 1 asignación acordada × $20–$75',
      },
    ],
    terms: `Para servicio de ruta, muestra las fechas o el número de visitas y usa el ciclo de cobro y la fecha de vencimiento acordados con el cliente. Separa los químicos extra o el trabajo de filtro del servicio de rutina. ${OWN_METHODS}`,
    faq: [
      {
        question: '¿La factura de piscina debe anotar cada visita?',
        answer:
          'Anota las fechas o el número de visitas y el periodo de cobro para que el cliente compare la factura con el registro de la ruta.',
      },
      {
        question: '¿Cómo cobro los químicos extra o el trabajo de filtro?',
        answer:
          'Pon los químicos y el servicio de filtro acordados en líneas aparte en lugar de mezclarlos con el cobro de la visita recurrente.',
      },
    ],
    relatedTrades: ['jardineria', 'handyman'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El tamaño de la piscina, el acceso, la frecuencia, los químicos y el tipo de filtro afectan el precio real; usa tus propias tarifas acordadas.',
  },
  'detallado-de-autos': {
    slug: 'detallado-de-autos',
    enSlug: 'mobile-detailing',
    trade: 'Detallado móvil de autos',
    title: 'Plantilla de factura de detallado de autos gratis | PaidQuick',
    description:
      'Haz una factura de detallado móvil con los datos del vehículo y del servicio, rangos de precio de ejemplo en Florida, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de detallado móvil debe identificar el vehículo y el paquete o los servicios que hiciste. Anota la fecha y el lugar del servicio, y separa el detallado interior, el lavado exterior, el tratamiento de manchas u otro extra aprobado. Si el tamaño o el estado del vehículo cambia el paquete acordado, anota el cambio antes de poner el total final.',
    details: [
      'Incluye el año, la marca y el modelo del vehículo u otra identificación que apruebe el cliente, sin agregar datos personales innecesarios. Describe el trabajo interior o exterior y anota los servicios opcionales solo cuando el cliente los eligió.',
      'Agrega el número de factura, la fecha de emisión, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total. Una nota como “detallado interior de sedán” le da al cliente más contexto que una sola línea que diga “detallado”.',
    ],
    lineItems: [
      { label: 'Detallado exterior de sedán', example: 'Rango de ejemplo: 1 vehículo × $100–$250' },
      { label: 'Detallado interior de sedán', example: 'Rango de ejemplo: 1 vehículo × $125–$275' },
      {
        label: 'Ajuste por SUV o vehículo grande',
        example: 'Rango de ejemplo: 1 vehículo × $35–$100',
      },
      {
        label: 'Lavado profundo de asientos o alfombra',
        example: 'Rango de ejemplo: 1 extra × $50–$150',
      },
    ],
    terms: `Para una cita, indica si el saldo se paga cuando el cliente revisa el vehículo o en otra fecha acordada. Muestra por separado el paquete elegido y los extras aprobados. ${OWN_METHODS}`,
    faq: [
      {
        question: '¿Qué datos del vehículo van en la factura?',
        answer:
          'Una identificación práctica como año, marca y modelo, o una descripción que apruebe el cliente, más la fecha del servicio y el trabajo elegido.',
      },
      {
        question: '¿Cómo pongo los extras del detallado?',
        answer:
          'Pon cada servicio elegido, como el lavado de asientos o el ajuste por tamaño, en su propia línea con el monto acordado.',
      },
    ],
    relatedTrades: ['limpieza', 'retiro-de-basura'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El tamaño del vehículo, su estado, el traslado y los servicios elegidos afectan el precio real; usa tus propios precios acordados.',
  },
  electricista: {
    slug: 'electricista',
    enSlug: 'electrician',
    trade: 'Electricista',
    title: 'Plantilla de factura de electricista gratis | PaidQuick',
    description:
      'Haz una factura de servicio el\u00e9ctrico con los detalles del trabajo, rangos de precio de ejemplo en Florida, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de electricista debe decirle al cliente en qu\u00e9 circuitos, l\u00e1mparas o aparatos trabajaste y qu\u00e9 qued\u00f3 hecho. Pon la direcci\u00f3n del servicio y la fecha de la visita arriba, y separa la visita, la mano de obra aprobada, las l\u00e1mparas o aparatos y los materiales como cable, breakers o cajas. Si el trabajo incluy\u00f3 un permiso o una inspecci\u00f3n, ponlo en su propia l\u00ednea.',
    details: [
      'Para una reparaci\u00f3n, describe el problema y el trabajo hecho en palabras sencillas, por ejemplo "cambio de breaker de 20A que se disparaba en la cocina". Para una instalaci\u00f3n, nombra la l\u00e1mpara o el aparato y el cuarto para que el cliente relacione cada l\u00ednea con el trabajo.',
      'Incluye el nombre de tu negocio, tu n\u00famero de licencia si tu estado lo exige en las facturas, el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el subtotal, el impuesto que aplique y el total. No pongas como hecho un trabajo que el cliente rechaz\u00f3.',
    ],
    lineItems: [
      {
        label: 'Visita de servicio y diagn\u00f3stico',
        example: 'Rango de ejemplo: 1 visita \u00d7 $85\u2013$175',
      },
      {
        label: 'Cambio de tomacorriente o interruptor',
        example: 'Rango de ejemplo: 1 aparato \u00d7 $75\u2013$200',
      },
      {
        label: 'Instalaci\u00f3n de l\u00e1mpara o ventilador de techo',
        example: 'Rango de ejemplo: 1 l\u00e1mpara \u00d7 $125\u2013$350',
      },
      {
        label: 'Cambio de breaker con piezas',
        example: 'Rango de ejemplo: 1 breaker \u00d7 $150\u2013$350',
      },
    ],
    terms: `Indica si el pago vence al terminar el trabajo o en una fecha acordada con el cliente. En trabajos grandes, anota el depósito ya pagado y el saldo pendiente. ${OWN_METHODS} Mantén la fecha de vencimiento igual a la de tu cotización escrita.`,
    faq: [
      {
        question:
          '\u00bfLos permisos deben ir en una l\u00ednea aparte en la factura del electricista?',
        answer:
          'S\u00ed. Una l\u00ednea separada para el permiso o la inspecci\u00f3n deja claro qu\u00e9 parte del total fue para el permiso y qu\u00e9 parte fue tu mano de obra y materiales.',
      },
      {
        question:
          '\u00bfQu\u00e9 tan detallada debe ser la descripci\u00f3n del trabajo el\u00e9ctrico?',
        answer:
          'Nombra el cuarto, el circuito, la l\u00e1mpara o el aparato y lo que hiciste, para que el cliente relacione cada l\u00ednea con el trabajo que vio.',
      },
    ],
    relatedTrades: ['aire-acondicionado', 'handyman'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El acceso, los materiales, los permisos y la zona de servicio cambian el precio real; usa los precios que acordaste con tu cliente.',
  },
  'contratista-general': {
    slug: 'contratista-general',
    enSlug: 'general-contractor',
    trade: 'Contratista general',
    title: 'Plantilla de factura de contratista general gratis | PaidQuick',
    description:
      'Plantilla de factura de contratista general gratis: qué incluir, un ejemplo de remodelación de baño de $9,600 con depósito, pago de avance y orden de cambio, y la herramienta gratis. Sin registro.',
    intro:
      'Una factura de contratista general funciona mejor cuando sigue las etapas del trabajo. Nombra el proyecto y la direcci\u00f3n, y cobra cada etapa terminada o pago de avance en su propia l\u00ednea: demolici\u00f3n, estructura, instalaciones, acabados, materiales y trabajo subcontratado. Muestra el dep\u00f3sito ya recibido y el saldo pendiente para que el cliente siempre sepa c\u00f3mo va el proyecto.',
    details: [
      'Para cobros por avance, di qu\u00e9 etapa o porcentaje del contrato cubre esta factura y qu\u00e9 falta. Menciona la cotizaci\u00f3n firmada o las \u00f3rdenes de cambio para que cada costo agregado tenga una aprobaci\u00f3n.',
      'Anota los materiales que compraste aparte de la mano de obra, y nombra los oficios subcontratados como electricidad o plomer\u00eda. Incluye el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el subtotal, el impuesto que aplique, el cr\u00e9dito del dep\u00f3sito y el saldo pendiente.',
    ],
    lineItems: [
      {
        label: 'Demolición y retiro de escombros (bañera, azulejo, tocador)',
        example: '1 etapa × $1,400.00 = $1,400.00',
      },
      {
        label: 'Plomería: tuberías e instalación de aparatos (subcontratista de plomería)',
        example: '1 etapa × $1,850.00 = $1,850.00',
      },
      {
        label:
          'Electricidad: tomacorriente GFCI, extractor y luz del tocador (subcontratista eléctrico)',
        example: '1 etapa × $950.00 = $950.00',
      },
      {
        label: 'Placa de cemento, azulejo, parche de drywall y pintura (mano de obra)',
        example: '1 etapa × $2,600.00 = $2,600.00',
      },
      {
        label: 'Materiales según recibos (azulejo, placa de cemento, tocador, aparatos)',
        example: '1 lote × $2,300.00 = $2,300.00',
      },
      {
        label: 'Orden de cambio aprobada: nicho empotrado en la ducha',
        example: '1 cambio × $500.00 = $500.00',
      },
    ],
    terms: `Usa las condiciones de tu contrato: depósito al firmar, pagos de avance por etapa y pago final al terminar. Muestra cada pago ya recibido y el saldo pendiente. ${OWN_METHODS} Los saldos grandes pueden necesitar un método con límites más altos.`,
    faq: [
      {
        question: '¿Qué debe incluir una factura de contratista general?',
        answer:
          'Los datos de tu negocio (y tu número de licencia si tu estado lo exige en los documentos), el cliente y la dirección del proyecto, el número de factura y las fechas, qué pago es (depósito, pago de avance o final), cada etapa, oficio subcontratado y materiales en su propia línea, las órdenes de cambio aprobadas, los pagos ya recibidos y el saldo pendiente.',
      },
      {
        question: '¿Cómo muestro el depósito y los pagos de avance en una factura de contratista?',
        answer:
          'Las líneas de la factura gratis no pueden ser negativas, así que cobra el saldo en una línea (por ejemplo "Remodelación de baño, saldo final") y escribe la cuenta completa en las notas: total del contrato, órdenes de cambio aprobadas, cada pago recibido con su fecha y el saldo pendiente. Con PaidQuick Pro puedes registrar el depósito y cada pago que recibes, y el saldo se actualiza solo.',
      },
      {
        question: '¿Las órdenes de cambio van en la factura?',
        answer:
          'Sí. Pon cada orden de cambio aprobada en su propia línea con fecha, con el mismo número y descripción que aprobó el cliente, y muestra el monto original del contrato y el nuevo total. No sumes el costo extra a las etapas originales. Con PaidQuick Pro, el cliente aprueba la orden de cambio desde un enlace y pasa a la factura.',
      },
      {
        question: '¿Pongo aparte el trabajo de subcontratistas y los materiales?',
        answer:
          'Normalmente sí. Nombrar el oficio (plomería, electricidad, aire acondicionado) en su propia línea le muestra al cliente quién hizo qué, y los materiales aparte facilitan comparar la factura con el contrato. Si el contrato es un precio fijo, cobra por etapa y deja el detalle en la descripción. El precio de los materiales debe seguir lo que dice tu contrato.',
      },
      {
        question: '¿Y los permisos y las renuncias de gravamen (lien waivers)?',
        answer:
          'Si tu contrato dice que el cliente paga los permisos, pon el costo del permiso en su propia línea. Algunos clientes o prestamistas piden una renuncia de gravamen con cada pago; las reglas y los formularios cambian según el estado, así que sigue los requisitos de tu estado y habla con un abogado con licencia si tienes dudas.',
      },
      {
        question: '¿La plantilla de factura de contratista general es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de contratista general que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['handyman', 'pintura', 'techos'],
    priceContext:
      'Precios de ejemplo solamente. El tamaño del proyecto, los materiales, los permisos, los subcontratistas y la zona cambian el precio; usa los precios de tu contrato firmado.',
  },
  'servicio-de-arboles': {
    slug: 'servicio-de-arboles',
    enSlug: 'tree-service',
    trade: 'Servicio de \u00e1rboles',
    title: 'Plantilla de factura de servicio de \u00e1rboles gratis | PaidQuick',
    description:
      'Haz una factura de poda, remoci\u00f3n de \u00e1rboles, molienda de tocones y retiro de ramas con rangos de ejemplo, condiciones de pago y una herramienta gratis.',
    intro:
      'Una factura de servicio de \u00e1rboles debe identificar cada \u00e1rbol o zona que trabajaste y lo que hiciste. Anota la direcci\u00f3n y la fecha del trabajo, y pon por separado la poda, la remoci\u00f3n, la molienda de tocones y el retiro de ramas. Describir el \u00e1rbol (por ejemplo "roble, patio de atr\u00e1s, unos 40 pies") ayuda al cliente a confirmar el trabajo sin llamarte.',
    details: [
      'Si se necesit\u00f3 equipo como cami\u00f3n canasta o gr\u00faa, ponlo en su propia l\u00ednea solo si era parte del precio acordado. Anota si fue trabajo de emergencia por tormenta y cualquier permiso que pidi\u00f3 la ciudad.',
      'Incluye el nombre y el contacto de tu negocio, el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el subtotal, el impuesto que aplique y el total. Menciona tu seguro o certificaci\u00f3n solo si es verdad y est\u00e1 vigente.',
    ],
    lineItems: [
      {
        label: 'Poda de \u00e1rbol (mediano)',
        example: 'Rango de ejemplo: 1 \u00e1rbol \u00d7 $250\u2013$700',
      },
      {
        label: 'Remoci\u00f3n de \u00e1rbol (mediano)',
        example: 'Rango de ejemplo: 1 \u00e1rbol \u00d7 $500\u2013$1,500',
      },
      {
        label: 'Molienda de toc\u00f3n',
        example: 'Rango de ejemplo: 1 toc\u00f3n \u00d7 $100\u2013$300',
      },
      {
        label: 'Retiro de ramas y escombros',
        example: 'Rango de ejemplo: 1 carga \u00d7 $75\u2013$250',
      },
    ],
    terms: `Indica si el pago vence al terminar o en otra fecha acordada. En remociones grandes, muestra el depósito ya pagado. ${OWN_METHODS} Pon la fecha de vencimiento real en la factura.`,
    faq: [
      {
        question: '\u00bfCada \u00e1rbol debe ir en su propia l\u00ednea?',
        answer:
          'En remociones y podas grandes, s\u00ed. Una l\u00ednea por \u00e1rbol o zona hace f\u00e1cil revisar el total y evita discusiones sobre lo que se incluy\u00f3.',
      },
      {
        question: '\u00bfPuedo cobrar el retiro de ramas?',
        answer:
          'S\u00ed, si era parte del precio acordado. Ponlo aparte para que el cliente vea que estaba incluido y no es una sorpresa.',
      },
    ],
    relatedTrades: ['jardineria', 'cuidado-de-cesped'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El tama\u00f1o del \u00e1rbol, la ubicaci\u00f3n, el acceso y el equipo cambian el precio real; usa tus precios cotizados.',
  },
  pisos: {
    slug: 'pisos',
    enSlug: 'flooring',
    trade: 'Instalaci\u00f3n de pisos',
    title: 'Plantilla de factura de instalaci\u00f3n de pisos gratis | PaidQuick',
    description:
      'Factura instalaciones de pisos con pies cuadrados, materiales, retiro y preparaci\u00f3n, rangos de ejemplo en Florida y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de pisos es m\u00e1s clara cuando se basa en los pies cuadrados. Nombra los cuartos y el tipo de piso, y pon por separado el retiro del piso viejo, la preparaci\u00f3n del subsuelo, la mano de obra por pie cuadrado, los materiales y los remates o transiciones. El cliente puede revisar la cuenta cuando ve el \u00e1rea y el precio.',
    details: [
      'Di qui\u00e9n compr\u00f3 el piso. Si el cliente compr\u00f3 el material, cobra solo tu mano de obra y suministros; si t\u00fa lo compraste, anota el producto y la cantidad. Anota mover muebles o la disposici\u00f3n del piso viejo solo si estaba en la cotizaci\u00f3n.',
      'Incluye el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el subtotal, el impuesto que aplique, el dep\u00f3sito recibido y el saldo pendiente. Usa los mismos pies cuadrados de la cotizaci\u00f3n o explica la diferencia.',
    ],
    lineItems: [
      { label: 'Retiro del piso viejo', example: 'Ejemplo: 400 pies\u00b2 \u00d7 $1.75 = $700.00' },
      {
        label: 'Mano de obra de instalaci\u00f3n de LVP',
        example: 'Ejemplo: 400 pies\u00b2 \u00d7 $3.00 = $1,200.00',
      },
      {
        label: 'Nivelaci\u00f3n y preparaci\u00f3n del subsuelo',
        example: 'Rango de ejemplo: 1 trabajo \u00d7 $150\u2013$600',
      },
      {
        label: 'Z\u00f3calos y remates de transici\u00f3n',
        example: 'Rango de ejemplo: 1 trabajo \u00d7 $150\u2013$500',
      },
    ],
    terms: `Usa las condiciones de depósito y pago final de tu cotización, y muestra el depósito ya recibido. Indica cuándo vence el saldo. ${OWN_METHODS}`,
    faq: [
      {
        question: '\u00bfLa factura de pisos debe mostrar los pies cuadrados?',
        answer:
          'S\u00ed. Mostrar los pies cuadrados y el precio por pie cuadrado le permite al cliente revisar el total r\u00e1pido.',
      },
      {
        question: '\u00bfY si el cliente compr\u00f3 el piso?',
        answer:
          'Anota que el cliente puso el material y cobra solo tu mano de obra, la preparaci\u00f3n y los suministros que pusiste t\u00fa.',
      },
    ],
    relatedTrades: ['pintura', 'contratista-general'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El tipo de material, la forma del cuarto, el estado del subsuelo y la zona cambian el precio real; usa tus precios acordados.',
  },
  mudanzas: {
    slug: 'mudanzas',
    enSlug: 'moving',
    trade: 'Mudanzas',
    title: 'Plantilla de factura de mudanzas gratis | PaidQuick',
    description:
      'Haz una factura de mudanza con horas del equipo, cami\u00f3n, empaque y millaje, rangos de ejemplo, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de mudanza debe mostrar c\u00f3mo se calcul\u00f3 el precio. Anota las direcciones de recogida y entrega, la fecha, el n\u00famero de ayudantes y las horas, y separa el cami\u00f3n, los materiales de empaque, los cargos por escaleras o distancia larga, y el viaje o millaje. Cuando el cliente ve las horas y la tarifa, el total es f\u00e1cil de aceptar.',
    details: [
      'En mudanzas por hora, escribe la hora de inicio y fin o el total de horas cobradas. En mudanzas de precio fijo, describe lo que inclu\u00eda el precio, como el n\u00famero de cuartos o muebles grandes, para explicar f\u00e1cilmente los extras.',
      'Incluye el nombre y el contacto de tu negocio, el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el dep\u00f3sito recibido, el subtotal y el total. Anota los art\u00edculos que el cliente pidi\u00f3 no mover.',
    ],
    lineItems: [
      {
        label: 'Equipo de 2 personas, mano de obra',
        example: 'Ejemplo: 4 horas \u00d7 $120.00 = $480.00',
      },
      {
        label: 'Cami\u00f3n y gasolina',
        example: 'Rango de ejemplo: 1 cami\u00f3n \u00d7 $100\u2013$250',
      },
      {
        label: 'Materiales de empaque',
        example: 'Rango de ejemplo: 1 l\u00ednea de materiales \u00d7 $40\u2013$200',
      },
      {
        label: 'Cargo por escaleras o distancia larga',
        example: 'Rango de ejemplo: 1 cargo \u00d7 $50\u2013$150',
      },
    ],
    terms: `Las mudanzas normalmente se pagan al terminar. Indica la fecha de vencimiento y muestra el depósito de reserva ya recibido. ${OWN_METHODS}`,
    faq: [
      {
        question: '\u00bfC\u00f3mo facturo una mudanza por hora?',
        answer:
          'Anota cu\u00e1ntos ayudantes, las horas trabajadas y la tarifa por hora, y luego agrega el cami\u00f3n, los materiales y los cargos acordados en l\u00edneas separadas.',
      },
      {
        question: '\u00bfEl dep\u00f3sito de reserva debe aparecer en la factura?',
        answer:
          'S\u00ed. Muestra el dep\u00f3sito como ya pagado para que el cliente vea exactamente cu\u00e1nto le falta.',
      },
    ],
    relatedTrades: ['retiro-de-basura', 'limpieza'],
    priceContext:
      'Ejemplos ilustrativos de Florida. La distancia, el n\u00famero de ayudantes, el tama\u00f1o de la casa y el acceso cambian el precio real; usa tus precios cotizados.',
  },
  'control-de-plagas': {
    slug: 'control-de-plagas',
    enSlug: 'pest-control',
    trade: 'Control de plagas',
    title: 'Plantilla de factura de control de plagas gratis | PaidQuick',
    description:
      'Cobra tratamientos de control de plagas y planes recurrentes con una factura clara, rangos de ejemplo, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de control de plagas debe decir qu\u00e9 se trat\u00f3 y cu\u00e1ndo. Anota la direcci\u00f3n, la fecha del tratamiento y el tipo de servicio, como tratamiento trimestral general, inspecci\u00f3n de termitas o exclusi\u00f3n de roedores. En planes recurrentes, indica el periodo de servicio que cubre la factura.',
    details: [
      'Separa el tratamiento inicial de las visitas de seguimiento y los extras de una sola vez. Si anotas las zonas tratadas, hazlo simple y exacto, por ejemplo "z\u00f3calos interiores, per\u00edmetro exterior, garaje".',
      'Incluye el nombre de tu negocio, el n\u00famero de licencia si tu estado lo exige, el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el subtotal, el impuesto que aplique y el total.',
    ],
    lineItems: [
      {
        label: 'Tratamiento inicial general de plagas',
        example: 'Rango de ejemplo: 1 servicio \u00d7 $125\u2013$250',
      },
      {
        label: 'Visita de servicio trimestral',
        example: 'Rango de ejemplo: 1 visita \u00d7 $85\u2013$150',
      },
      {
        label: 'Inspecci\u00f3n de termitas',
        example: 'Rango de ejemplo: 1 inspecci\u00f3n \u00d7 $75\u2013$150',
      },
      {
        label: 'Exclusi\u00f3n de roedores y trampas',
        example: 'Rango de ejemplo: 1 trabajo \u00d7 $200\u2013$600',
      },
    ],
    terms: `Para tratamientos de una vez, indica si el pago vence al terminar o en una fecha fija. En planes recurrentes, repite el plan, el periodo de servicio y la fecha de vencimiento en cada factura. ${OWN_METHODS}`,
    faq: [
      {
        question: '\u00bfC\u00f3mo facturo un plan recurrente de control de plagas?',
        answer:
          'Nombra el plan, la visita o el periodo que cubre y el precio, y usa el mismo formato cada vez para que el cliente lo reconozca.',
      },
      {
        question: '\u00bfLas visitas de seguimiento van en l\u00edneas separadas?',
        answer:
          'S\u00ed, cuando se cobran aparte. Si ya est\u00e1n incluidas en el precio, agrega una nota que lo diga.',
      },
    ],
    relatedTrades: ['cuidado-de-cesped', 'limpieza'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El tama\u00f1o de la casa, el tipo de plaga y el plan de tratamiento cambian el precio real; usa tus precios acordados.',
  },
  carpinteria: {
    slug: 'carpinteria',
    enSlug: 'carpentry',
    trade: 'Carpinter\u00eda',
    title: 'Plantilla de factura de carpinter\u00eda gratis | PaidQuick',
    description:
      'Haz una factura de carpinter\u00eda para molduras, gabinetes, decks y reparaciones con mano de obra, materiales, rangos de ejemplo y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de carpinter\u00eda debe describir lo que construiste o reparaste y d\u00f3nde. Anota la direcci\u00f3n y las fechas, y separa la mano de obra, la madera y herrajes, el acabado y el retiro de escombros. Para trabajos a la medida, una descripci\u00f3n corta como "repisas empotradas, sala, 8 pies" ayuda al cliente a relacionar la factura con el trabajo.',
    details: [
      'Cobra la mano de obra por hora o por trabajo, como lo acordaste en la cotizaci\u00f3n. Pon los materiales en su propia l\u00ednea y di si el precio incluye tinte, pintura o acabado.',
      'Incluye el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el dep\u00f3sito recibido, el subtotal, el impuesto que aplique y el saldo pendiente.',
    ],
    lineItems: [
      {
        label: 'Instalaci\u00f3n de molduras y z\u00f3calos',
        example: 'Ejemplo: 100 pies lineales \u00d7 $5.00 = $500.00',
      },
      {
        label: 'Mano de obra de carpinter\u00eda',
        example: 'Ejemplo: 8 horas \u00d7 $75.00 = $600.00',
      },
      {
        label: 'Madera y herrajes',
        example: 'Rango de ejemplo: 1 l\u00ednea de materiales \u00d7 $150\u2013$900',
      },
      {
        label: 'Instalar y ajustar puerta',
        example: 'Rango de ejemplo: 1 puerta \u00d7 $125\u2013$300',
      },
    ],
    terms: `Usa las condiciones de depósito y pago final de tu cotización, y muestra el depósito ya pagado. Indica cuándo vence el saldo. ${OWN_METHODS}`,
    faq: [
      {
        question: '\u00bfLos materiales de carpinter\u00eda se cobran aparte?',
        answer:
          'S\u00ed. Poner la madera y los herrajes aparte de la mano de obra deja claro cu\u00e1nto pag\u00f3 el cliente en materiales y cu\u00e1nto por tu tiempo.',
      },
      {
        question: '\u00bfPuedo cobrar un trabajo a la medida en una sola l\u00ednea?',
        answer:
          'Puedes, pero una descripci\u00f3n corta de lo que construiste y d\u00f3nde hace que el cliente apruebe la factura mucho m\u00e1s f\u00e1cil.',
      },
    ],
    relatedTrades: ['handyman', 'pisos'],
    priceContext:
      'Ejemplos ilustrativos de Florida. Los materiales, el dise\u00f1o y el tama\u00f1o del trabajo cambian el precio real; usa tus precios cotizados.',
  },
  cercas: {
    slug: 'cercas',
    enSlug: 'fencing',
    trade: 'Instalaci\u00f3n de cercas',
    title: 'Plantilla de factura de instalaci\u00f3n de cercas gratis | PaidQuick',
    description:
      'Factura instalaciones y reparaciones de cercas con pies lineales, portones, retiro y materiales, rangos de ejemplo en Florida y una herramienta gratis.',
    intro:
      'Una factura de cercas es m\u00e1s f\u00e1cil de revisar cuando usa pies lineales. Nombra la propiedad y el tipo de cerca, y pon por separado la instalaci\u00f3n por pie, los portones, el retiro de la cerca vieja y los materiales o concreto. Anota la altura y el material, por ejemplo "madera de privacidad de 6 pies" o "aluminio de 4 pies".',
    details: [
      'Si el trabajo incluy\u00f3 un permiso o la aprobaci\u00f3n de la asociaci\u00f3n (HOA), pon el costo del permiso aparte. Para reparaciones, describe la secci\u00f3n reparada y cu\u00e1ntos postes o paneles cambiaste.',
      'Incluye el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el dep\u00f3sito recibido, el subtotal, el impuesto que aplique y el saldo pendiente.',
    ],
    lineItems: [
      {
        label: 'Cerca de privacidad de madera de 6 pies, instalada',
        example: 'Ejemplo: 150 pies lineales \u00d7 $35.00 = $5,250.00',
      },
      {
        label: 'Port\u00f3n peatonal con herrajes',
        example: 'Rango de ejemplo: 1 port\u00f3n \u00d7 $250\u2013$600',
      },
      {
        label: 'Retiro de cerca vieja y escombros',
        example: 'Ejemplo: 150 pies lineales \u00d7 $5.00 = $750.00',
      },
      { label: 'Cambio de poste', example: 'Rango de ejemplo: 1 poste \u00d7 $75\u2013$175' },
    ],
    terms: `Los trabajos de cercas muchas veces piden un depósito antes de pedir los materiales. Muestra el depósito ya recibido y el saldo que vence al terminar. ${OWN_METHODS}`,
    faq: [
      {
        question: '\u00bfLa factura de cercas debe mostrar pies lineales?',
        answer:
          'S\u00ed. Los pies lineales por la tarifa es como se calcula la mayor\u00eda de las cercas, as\u00ed que mostrar ambos le permite al cliente revisar el total.',
      },
      {
        question: '\u00bfLos portones van en l\u00edneas separadas?',
        answer:
          'S\u00ed. Un port\u00f3n normalmente cuesta m\u00e1s que una secci\u00f3n de cerca, as\u00ed que una l\u00ednea aparte mantiene el total f\u00e1cil de entender.',
      },
    ],
    relatedTrades: ['jardineria', 'contratista-general'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El material, la altura, el terreno y los permisos cambian el precio real; usa tus precios cotizados.',
  },
  drywall: {
    slug: 'drywall',
    enSlug: 'drywall',
    trade: 'Drywall',
    title: 'Plantilla de factura de drywall gratis | PaidQuick',
    description:
      'Cobra instalaci\u00f3n, acabado y parches de drywall con una factura clara, rangos de ejemplo, condiciones de pago y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de drywall debe mostrar el \u00e1rea y el nivel de acabado. Nombra los cuartos, y pon por separado la instalaci\u00f3n, la cinta y el acabado, la textura y los parches. En trabajo nuevo, los pies cuadrados o las l\u00e1minas hacen f\u00e1cil revisar el total; en reparaciones, describe cada parche y su tama\u00f1o.',
    details: [
      'Di si el primer o la pintura est\u00e1n incluidos o los har\u00e1 otro oficio. Si quitaste drywall da\u00f1ado, pon la demolici\u00f3n y el retiro aparte cuando estaban en la cotizaci\u00f3n.',
      'Incluye el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el dep\u00f3sito recibido, el subtotal, el impuesto que aplique y el saldo pendiente.',
    ],
    lineItems: [
      {
        label: 'Instalar drywall (mano de obra)',
        example: 'Ejemplo: 500 pies\u00b2 \u00d7 $1.00 = $500.00',
      },
      {
        label: 'Cinta, masilla y acabado',
        example: 'Ejemplo: 500 pies\u00b2 \u00d7 $1.25 = $625.00',
      },
      { label: 'Parche peque\u00f1o', example: 'Rango de ejemplo: 1 parche \u00d7 $100\u2013$250' },
      { label: 'Igualar textura', example: 'Rango de ejemplo: 1 cuarto \u00d7 $150\u2013$450' },
    ],
    terms: `Indica si el pago vence al terminar o en otra fecha acordada con el cliente, y muestra el depósito ya recibido. ${OWN_METHODS}`,
    faq: [
      {
        question: '\u00bfC\u00f3mo facturo reparaciones de drywall?',
        answer:
          'Anota cada reparaci\u00f3n con su ubicaci\u00f3n y tama\u00f1o aproximado, por ejemplo "parche en el techo del pasillo, unos 2 x 2 pies", y su precio.',
      },
      {
        question: '\u00bfLa pintura va en la factura de drywall?',
        answer:
          'Solo si t\u00fa pintaste. Si no, agrega una nota que diga que las paredes quedaron listas para pintar.',
      },
    ],
    relatedTrades: ['pintura', 'handyman'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El \u00e1rea, el nivel de acabado y el acceso cambian el precio real; usa tus precios acordados.',
  },
  'reparacion-de-electrodomesticos': {
    slug: 'reparacion-de-electrodomesticos',
    enSlug: 'appliance-repair',
    trade: 'Reparaci\u00f3n de electrodom\u00e9sticos',
    title: 'Plantilla de factura de reparaci\u00f3n de electrodom\u00e9sticos gratis | PaidQuick',
    description:
      'Haz una factura de reparaci\u00f3n de electrodom\u00e9sticos con diagn\u00f3stico, mano de obra y piezas, rangos de ejemplo en Florida y una herramienta gratis.',
    intro:
      'Una factura de reparaci\u00f3n de electrodom\u00e9sticos debe identificar el aparato y lo que se arregl\u00f3. Incluye la marca y el tipo, por ejemplo "lavadora Whirlpool de carga superior", el problema reportado y la reparaci\u00f3n hecha. Separa el cargo de diagn\u00f3stico, la mano de obra y cada pieza de reemplazo para que el cliente vea a d\u00f3nde fue su dinero.',
    details: [
      'Si el cargo de diagn\u00f3stico se descuenta de la reparaci\u00f3n, muestra el cr\u00e9dito en su propia l\u00ednea. Si el cliente no quiso la reparaci\u00f3n, cobra solo la visita de diagn\u00f3stico.',
      'Incluye el n\u00famero de factura, la fecha de la visita, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total. La garant\u00eda de las piezas debe ser igual a la que de verdad ofreces.',
    ],
    lineItems: [
      {
        label: 'Visita de diagn\u00f3stico',
        example: 'Rango de ejemplo: 1 visita \u00d7 $75\u2013$150',
      },
      {
        label: 'Mano de obra de reparaci\u00f3n',
        example: 'Rango de ejemplo: 1 reparaci\u00f3n \u00d7 $100\u2013$250',
      },
      { label: 'Pieza de reemplazo', example: 'Rango de ejemplo: 1 pieza \u00d7 $40\u2013$300' },
      {
        label: 'Cr\u00e9dito del cargo de diagn\u00f3stico',
        example: 'Rango de ejemplo: 1 cr\u00e9dito \u00d7 $75\u2013$150',
      },
    ],
    terms: `Las reparaciones normalmente se pagan al terminar. Indica la fecha de vencimiento. ${OWN_METHODS}`,
    faq: [
      {
        question: '\u00bfEl diagn\u00f3stico debe ir separado de la reparaci\u00f3n?',
        answer:
          'S\u00ed. Una l\u00ednea aparte deja claro cu\u00e1nto cost\u00f3 la visita, y una l\u00ednea de cr\u00e9dito muestra cu\u00e1ndo se descont\u00f3 de la reparaci\u00f3n.',
      },
      {
        question: '\u00bfQu\u00e9 datos del aparato van en la factura?',
        answer:
          'La marca, el tipo de aparato y el problema que arreglaste. El n\u00famero de modelo ayuda si lo tienes.',
      },
    ],
    relatedTrades: ['aire-acondicionado', 'electricista'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El tipo de aparato, la marca y el precio de las piezas cambian el costo real; usa tus precios cotizados.',
  },
  fotografia: {
    slug: 'fotografia',
    enSlug: 'photography',
    trade: 'Fotograf\u00eda',
    title: 'Plantilla de factura de fotograf\u00eda gratis | PaidQuick',
    description:
      'Factura sesiones de fotos, eventos, edici\u00f3n e impresiones con una factura de fotograf\u00eda clara, rangos de ejemplo, dep\u00f3sitos y una herramienta gratis.',
    intro:
      'Una factura de fotograf\u00eda debe decir qu\u00e9 est\u00e1 pagando el cliente: la sesi\u00f3n o el evento, las horas de cobertura, el n\u00famero de fotos editadas y cualquier impresi\u00f3n o \u00e1lbum. Anota la fecha y el lugar de la sesi\u00f3n, y muestra el anticipo de reserva ya pagado para que el saldo pendiente quede claro.',
    details: [
      'Pon los extras como horas adicionales, edici\u00f3n urgente, viaje o segundo fot\u00f3grafo en l\u00edneas separadas. Si importa la fecha de entrega de la galer\u00eda, agr\u00e9gala en las notas.',
      'Incluye el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el anticipo recibido, el subtotal, el impuesto que aplique y el saldo pendiente.',
    ],
    lineItems: [
      {
        label: 'Sesi\u00f3n de retrato (1 hora)',
        example: 'Rango de ejemplo: 1 sesi\u00f3n \u00d7 $150\u2013$400',
      },
      { label: 'Cobertura de evento', example: 'Ejemplo: 4 horas \u00d7 $175.00 = $700.00' },
      {
        label: 'Fotos digitales editadas',
        example: 'Rango de ejemplo: 1 galer\u00eda \u00d7 $100\u2013$400',
      },
      { label: 'Cargo de viaje', example: 'Rango de ejemplo: 1 viaje \u00d7 $25\u2013$100' },
    ],
    terms: `Muchos fotógrafos piden un anticipo para reservar la fecha y cobran el saldo antes o el día de la sesión. Muestra el anticipo como ya pagado e indica cuándo vence el saldo. ${OWN_METHODS}`,
    faq: [
      {
        question: '\u00bfC\u00f3mo muestro el anticipo de reserva?',
        answer:
          'Pon el precio completo del paquete, luego el anticipo ya pagado y el saldo pendiente.',
      },
      {
        question: '\u00bfEl n\u00famero de fotos editadas va en la factura?',
        answer:
          'S\u00ed. Decir cu\u00e1ntas fotos editadas incluye evita confusiones cuando entregas la galer\u00eda.',
      },
    ],
    relatedTrades: ['detallado-de-autos', 'limpieza'],
    priceContext:
      'Ejemplos ilustrativos de Florida. La duraci\u00f3n de la sesi\u00f3n, la edici\u00f3n y el viaje cambian el precio real; usa los precios de tus paquetes.',
  },
  'peluqueria-canina': {
    slug: 'peluqueria-canina',
    enSlug: 'dog-grooming',
    trade: 'Peluquer\u00eda canina',
    title: 'Plantilla de factura de peluquer\u00eda canina gratis | PaidQuick',
    description:
      'Haz una factura de peluquer\u00eda canina para ba\u00f1os, cortes completos, u\u00f1as y extras, con rangos de ejemplo y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de peluquer\u00eda canina debe nombrar a la mascota y los servicios. Anota el nombre y el tama\u00f1o del perro, la fecha de la cita y cada servicio, como ba\u00f1o y cepillado, corte completo, corte de u\u00f1as o limpieza de dientes. Si eres peluquero m\u00f3vil, pon el cargo de visita aparte.',
    details: [
      'Anota los cargos extra, como desenredado o tratamiento contra pulgas, solo cuando el due\u00f1o los aprob\u00f3. Pon el nombre del perro en cada l\u00ednea o en el encabezado para que los due\u00f1os con varias mascotas distingan las facturas.',
      'Incluye el nombre y el contacto de tu negocio, el n\u00famero de factura, la fecha de la cita, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total.',
    ],
    lineItems: [
      {
        label: 'Corte completo (perro mediano)',
        example: 'Rango de ejemplo: 1 corte \u00d7 $60\u2013$110',
      },
      {
        label: 'Ba\u00f1o y cepillado',
        example: 'Rango de ejemplo: 1 ba\u00f1o \u00d7 $35\u2013$70',
      },
      { label: 'Corte de u\u00f1as', example: 'Rango de ejemplo: 1 servicio \u00d7 $15\u2013$30' },
      {
        label: 'Cargo de visita m\u00f3vil',
        example: 'Rango de ejemplo: 1 visita \u00d7 $15\u2013$40',
      },
    ],
    terms: `La peluquería normalmente se paga al recoger a la mascota o al terminar la cita. Indica la fecha de vencimiento. ${OWN_METHODS}`,
    faq: [
      {
        question: '\u00bfEl nombre del perro debe ir en la factura?',
        answer:
          'S\u00ed. Ayuda a los due\u00f1os con m\u00e1s de una mascota y hace m\u00e1s f\u00e1cil buscar en tus registros.',
      },
      {
        question: '\u00bfC\u00f3mo cobro servicios extra como el desenredado?',
        answer:
          'Agrega cada extra aprobado en su propia l\u00ednea con su precio para que el due\u00f1o vea exactamente qu\u00e9 se agreg\u00f3.',
      },
    ],
    relatedTrades: ['limpieza', 'detallado-de-autos'],
    priceContext:
      'Ejemplos ilustrativos de Florida. La raza, el tama\u00f1o, el estado del pelo y el viaje cambian el precio real; usa tu propia lista de precios.',
  },
};

export const spanishEstimateTemplatePages: Partial<
  Record<SpanishTradeSlug, SpanishEstimateTemplatePage>
> = {
  'cuidado-de-cesped': {
    slug: 'cuidado-de-cesped',
    enSlug: 'lawn-care',
    trade: 'Cuidado de césped',
    title: 'Plantilla de cotización para cuidado de césped',
    description:
      'Organiza las visitas, el trabajo de temporada, los materiales y el depósito opcional con esta plantilla de cotización editable de PaidQuick Pro.',
    intro:
      'Usa esta guía de cotización para definir la propiedad, la frecuencia del servicio y el trabajo incluido antes de empezar una ruta o un proyecto de una sola vez. Pon el corte de rutina aparte de la limpieza de temporada, la siembra, el mulch u otros trabajos que pidan para que el cliente revise el alcance.',
    items: [
      { label: 'Corte y orillado', example: 'Ejemplo: 4 visitas × $45.00 = $180.00' },
      { label: 'Poda de setos', example: 'Ejemplo: 1 servicio = $95.00' },
      { label: 'Mulch y colocación', example: 'Ejemplo: 3 yardas cúbicas × $60.00 = $180.00' },
    ],
    scope:
      'Nombra la propiedad y las fechas que cubre, anota la frecuencia de visitas, identifica los materiales y explica lo que no incluye. Usa las notas de la cotización para instrucciones de acceso u opciones que apruebe el cliente.',
  },
  'lavado-a-presion': {
    slug: 'lavado-a-presion',
    enSlug: 'pressure-washing',
    trade: 'Lavado a presión',
    title: 'Plantilla de cotización de lavado a presión',
    description:
      'Define las superficies, el método de limpieza y el depósito opcional en esta plantilla de cotización de lavado a presión de PaidQuick Pro.',
    intro:
      'Usa esta guía de cotización para nombrar las superficies y áreas de la propiedad que incluye el trabajo antes de agendarlo. Separa el driveway, la banqueta, el exterior de la casa, el patio o la cerca cuando el trabajo cubra materiales o métodos de limpieza distintos.',
    items: [
      { label: 'Limpieza del driveway', example: 'Ejemplo: 1 servicio = $185.00' },
      { label: 'Patio y banqueta', example: 'Ejemplo: 1 servicio = $145.00' },
      { label: 'Tratamiento o productos acordados', example: 'Ejemplo: 1 asignación = $55.00' },
    ],
    scope:
      'Identifica las áreas, los tamaños aproximados, el acceso y cualquier tratamiento solicitado. Indica si incluye mover muebles o enjuagar áreas cercanas y anota claramente lo que no incluye.',
  },
  pintura: {
    slug: 'pintura',
    enSlug: 'painting',
    trade: 'Pintura',
    title: 'Plantilla de cotización de pintura',
    description:
      'Organiza los cuartos, la preparación, las manos de pintura y los materiales con esta plantilla de cotización de PaidQuick Pro.',
    intro:
      'Usa esta guía de cotización para relacionar el precio con los cuartos, las superficies, la preparación y el acabado. Separa la mano de obra de la pintura y los materiales cuando eso haga el alcance más fácil de aprobar, e identifica cada cuarto o área exterior incluida.',
    items: [
      { label: 'Preparación y protección del cuarto', example: 'Ejemplo: 1 etapa = $325.00' },
      {
        label: 'Pintura de paredes interiores',
        example: 'Ejemplo: 2 cuartos × $650.00 = $1,300.00',
      },
      { label: 'Asignación para pintura y primer', example: 'Ejemplo: 1 asignación = $280.00' },
    ],
    scope:
      'Anota las superficies, el número de manos, las tareas de preparación, el acabado previsto y lo que no incluye, como reparaciones o cambios de color. Menciona aparte cualquier cambio aprobado si cambia el alcance.',
  },
  limpieza: {
    slug: 'limpieza',
    enSlug: 'cleaning',
    trade: 'Limpieza',
    title: 'Plantilla de cotización de limpieza',
    description:
      'Define los cuartos, el nivel de limpieza, los extras y el depósito opcional en esta plantilla de cotización de limpieza de PaidQuick Pro.',
    intro:
      'Usa esta guía de cotización para describir la propiedad, el número de cuartos y el nivel de limpieza antes de una visita única o recurrente. Pon los extras solicitados, como limpiar dentro del horno, ventanas por dentro o cambio de sábanas, en su propia línea.',
    items: [
      { label: 'Limpieza regular de casa', example: 'Ejemplo: 1 servicio = $175.00' },
      { label: 'Extra: dentro del horno', example: 'Ejemplo: 1 extra = $40.00' },
      {
        label: 'Limpieza de ventanas por dentro',
        example: 'Ejemplo: 6 ventanas × $12.00 = $72.00',
      },
    ],
    scope:
      'Nombra la propiedad y la fecha del servicio, aclara qué cuartos incluye y anota lo que supones sobre el estado o el acceso. Deja visibles los extras solicitados y la frecuencia de visitas antes de que el cliente apruebe.',
  },
};

export const spanishInvoiceTemplateSlugs = Object.keys(
  spanishInvoiceTemplatePages,
) as SpanishTradeSlug[];

export const spanishEstimateTemplateSlugs = Object.keys(
  spanishEstimateTemplatePages,
) as SpanishTradeSlug[];

export function spanishInvoiceTemplatePage(slug: string): SpanishInvoiceTemplatePage | null {
  return spanishInvoiceTemplatePages[slug as SpanishTradeSlug] ?? null;
}

export function spanishEstimateTemplatePage(slug: string): SpanishEstimateTemplatePage | null {
  return spanishEstimateTemplatePages[slug as SpanishTradeSlug] ?? null;
}

/** hreflang pairs for a Spanish trade page and its English twin. */
export function templateLanguageAlternates(enPath: string, esPath: string): Record<string, string> {
  return { 'en-US': enPath, 'es-US': esPath, 'x-default': enPath };
}
