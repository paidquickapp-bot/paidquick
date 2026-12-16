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
  | 'remodelacion'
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
    h1: 'Plantilla de factura de pintura gratis',
    lead: 'Cobra cada cuarto, la preparación, la pintura y los cambios aprobados en una sola factura clara, muestra el depósito y el saldo, y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de pintura gratis: qué incluir, un ejemplo de $1,850 de pintura interior con depósito de $600, consejos de depósito y órdenes de cambio, y la herramienta gratis. Sin registro.',
    intro:
      'Una factura de pintura debe ayudar al cliente a relacionar el monto final con el alcance acordado. Incluye el nombre de tu negocio y tus datos de contacto, el cliente y la dirección del proyecto, el número de factura, la fecha de emisión, la fecha de vencimiento y la referencia de la cotización si usas una. Describe las superficies o cuartos terminados, el acabado o las manos de pintura, la preparación, los materiales y los cambios aprobados. Si cobras por etapas, identifica la etapa para que la factura no se confunda con un depósito, un pago parcial o el saldo final.',
    details: [
      'Desglosa la preparación —resanar, lijar, sellar, aplicar primer, cubrir o proteger muebles— cuando sea parte del alcance acordado. Anota la pintura y los materiales por separado cuando el cliente necesite un registro de lo que pusiste.',
      'En un proyecto de varios cuartos o exterior, usa una línea por cuarto, fachada o etapa. Incluye cantidades como cuartos, pies cuadrados, puertas u horas solo cuando ayuden a entender el cálculo.',
    ],
    lineItems: [
      {
        label: 'Sala: resanar, lijar, primer en partes, dos manos en paredes',
        example: '1 cuarto × $720.00 = $720.00',
      },
      {
        label: 'Pasillo: paredes y zócalos, preparación y dos manos',
        example: '1 área × $445.00 = $445.00',
      },
      {
        label: 'Puertas interiores: ambos lados, dos manos',
        example: '5 puertas × $85.00 = $425.00',
      },
      {
        label: 'Primer y pintura (asignación)',
        example: '1 asignación × $260.00 = $260.00',
      },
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
    whatToInclude: {
      heading: 'Qué poner en una factura de pintura',
      items: [
        {
          label: 'Tu negocio y el cliente',
          body: 'Nombre del negocio, teléfono o correo, el nombre del cliente y la dirección de la casa o el edificio que pintaste.',
        },
        {
          label: 'Número de factura, fechas y cotización',
          body: 'Un número de factura, la fecha de emisión, la fecha de vencimiento escrita como fecha de calendario y la cotización que sigue si mandaste una.',
        },
        {
          label: 'Una línea por cuarto o superficie',
          body: 'Nombra el cuarto, la pared, el juego de puertas o el lado exterior y lo que incluiste, como paredes y molduras, dos manos. Solo "pintura" es difícil de revisar.',
        },
        {
          label: 'Preparación',
          body: 'Resanar, lijar, sellar, aplicar primer y cubrir toman tiempo. Ponlos en la descripción o en su propia línea cuando fueron parte del precio.',
        },
        {
          label: 'Pintura y materiales',
          body: 'Pon la pintura, el primer y los materiales en su propia línea y di si es una asignación o el costo real. El nombre del color y el acabado ayudan al cliente después.',
        },
        {
          label: 'Cambios, depósito y saldo',
          body: 'Los cambios aprobados en líneas con fecha, el depósito ya pagado, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: pintura interior de $1,850',
      intro:
        'Trabajo de ejemplo: Rivera Painting Co. pinta una sala, un pasillo y cinco puertas interiores para Maria Lopez. Ella pagó un depósito de $600 al aprobar la cotización. Esta es la factura final.',
      lines: [
        {
          description: 'Sala: resanar, lijar, primer en partes, dos manos en paredes',
          quantity: '1 cuarto',
          rate: '$720.00',
          amount: '$720.00',
        },
        {
          description: 'Pasillo: paredes y zócalos, preparación y dos manos',
          quantity: '1 área',
          rate: '$445.00',
          amount: '$445.00',
        },
        {
          description: 'Puertas interiores: ambos lados, dos manos',
          quantity: '5 puertas',
          rate: '$85.00',
          amount: '$425.00',
        },
        {
          description: 'Primer y pintura (asignación)',
          quantity: '1',
          rate: '$260.00',
          amount: '$260.00',
        },
      ],
      total: '$1,850.00',
      notes:
        'Total del trabajo: $1,850.00. Depósito recibido al aprobar la cotización: $600.00. Saldo pendiente: $1,250.00 antes de la fecha de vencimiento. Colores y acabado según la cotización aprobada. Paga por Zelle o Venmo (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa el trabajo y el precio que acordaste con tu cliente.',
        'En la factura gratis, cobra una línea por el saldo (por ejemplo "Pintura interior: sala, pasillo, 5 puertas, saldo después de $600 de depósito", $1,250) y deja la lista de cuartos y la cuenta completa en las notas, porque las líneas gratis no pueden ser negativas.',
        'Marca la factura como factura final para que el cliente no la confunda con otro depósito o un cobro de avance.',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito para trabajos de pintura',
      paragraphs: [
        'Los pintores muchas veces compran la pintura y apartan días antes de la primera mano. Pedir un depósito cuando el cliente aprueba la cotización cubre esos materiales y aparta las fechas, para que no pagues la pintura de tu bolsillo.',
        'Escribe en la cotización el monto del depósito, lo que cubre y cuándo se paga antes de comprar nada. En proyectos largos, cobra por etapas con nombre (depósito, avance por cuarto o por lado de la casa, saldo final). Algunos estados limitan cuánto puede cobrar por adelantado un contratista de mejoras del hogar; revisa las reglas de tu estado.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace; cuando confirmas el depósito, pasa a la factura y el saldo ya aparece calculado.',
      ],
    },
    changeOrderTips: {
      heading: 'Órdenes de cambio: colores nuevos, cuartos extra, reparaciones sorpresa',
      paragraphs: [
        'Los trabajos de pintura cambian en el lugar: el cliente escoge otro color después de la primera mano, agrega una pared de acento o una recámara, o el drywall debajo del papel viejo necesita más reparación. Antes de hacer el trabajo extra, dile al cliente qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Cambio aprobado (10 nov): pared de acento en la recámara, dos manos", en vez de subir el precio del cuarto original.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
  },
  'lavado-a-presion': {
    slug: 'lavado-a-presion',
    enSlug: 'pressure-washing',
    trade: 'Lavado a presión',
    title: 'Plantilla de factura de lavado a presión gratis | PaidQuick',
    h1: 'Plantilla de factura de lavado a presión gratis',
    lead: 'Cobra el driveway, las banquetas, el lavado de la casa y los tratamientos de manchas en una sola factura clara, pon cómo te paga el cliente y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de lavado a presión gratis: qué incluir, un ejemplo de $525 de driveway y lavado de casa, consejos de depósito y trabajo extra, y la herramienta gratis. Sin registro.',
    intro:
      'Una factura de lavado a presión debe nombrar la propiedad, la fecha del servicio y las áreas que limpiaste para que el cliente confirme lo que se hizo. Agrega los datos de tu negocio y del cliente, el número de factura, la fecha de emisión, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total. Usa líneas separadas para el driveway, las banquetas, el patio, la terraza, la cerca, el exterior de la casa u otras superficies. Si el precio depende de los pies cuadrados, los pies lineales, un cobro mínimo o el acceso, dilo en la descripción o en las notas.',
    details: [
      'Anota las áreas del servicio y la preparación acordada, como mover muebles ligeros o enjuagar una sección específica. Si incluiste un tratamiento, detergente, quitamanchas o sellador, ponlo aparte para que la factura diga más que solo “lavado a presión”.',
      'En trabajos comerciales, incluye el contacto del lugar o la orden de compra si existe. En trabajos residenciales, la dirección y una descripción corta de las superficies suelen ser suficientes.',
    ],
    lineItems: [
      {
        label: 'Limpieza del driveway, 600 pies² (limpiador de superficies)',
        example: '600 pies² × $0.25 = $150.00',
      },
      {
        label: 'Banqueta del frente y escalones, 160 pies²',
        example: '160 pies² × $0.25 = $40.00',
      },
      { label: 'Lavado suave de la casa, un piso', example: '1 casa × $300.00 = $300.00' },
      {
        label: 'Tratamiento de manchas de aceite y óxido (driveway)',
        example: '1 tratamiento × $35.00 = $35.00',
      },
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
      {
        question: '¿Cobro por pie cuadrado o por área?',
        answer:
          'Las dos formas funcionan si coinciden con tu cotización. Los pies cuadrados (por ejemplo "600 pies² × $0.25") explican el precio en superficies planas como el driveway; un precio fijo por área o por casa es más sencillo para paredes, terrazas y cercas. Usa en la factura la misma base que aprobó el cliente.',
      },
      {
        question: '¿Cómo muestro un cobro mínimo?',
        answer:
          'Si un trabajo pequeño no llega a tu mínimo, pon una sola línea como "Cobro mínimo de servicio (patio, 120 pies²)" con tu precio mínimo, para que el cliente vea por qué el total es más alto que la cuenta por pie cuadrado.',
      },
      {
        question: '¿Y si no salen todas las manchas?',
        answer:
          'Dilo antes de empezar y otra vez en las notas de la factura, por ejemplo "Manchas viejas de aceite aclaradas, no eliminadas por completo, como hablamos". Las notas claras evitan problemas de pago después.',
      },
      {
        question: '¿La plantilla de factura de lavado a presión es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de lavado a presión que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    whatToInclude: {
      heading: 'Qué poner en una factura de lavado a presión',
      items: [
        {
          label: 'Tu negocio y el cliente',
          body: 'Nombre del negocio, teléfono o correo, el nombre del cliente y la dirección de la propiedad. Para administradores de propiedades, agrega la unidad o el edificio y el número de orden de trabajo.',
        },
        {
          label: 'Número de factura y fechas',
          body: 'Un número de factura, la fecha de emisión, la fecha del servicio y la fecha de vencimiento escrita como fecha de calendario.',
        },
        {
          label: 'Una línea por superficie',
          body: 'Driveway, banqueta, patio, paredes, terraza, cerca o techo, cada uno en su línea, con el tamaño (pies cuadrados o lineales) si así calculaste el precio.',
        },
        {
          label: 'Método y tratamientos',
          body: 'Anota si fue limpieza a presión o lavado suave, y pon los tratamientos de aceite, óxido, algas o moho y el sellador en sus propias líneas.',
        },
        {
          label: 'Mínimos, acceso y extras',
          body: 'Un cobro mínimo, tiempo extra por acceso difícil o extras aprobados, cada uno con una nota corta y la fecha en que el cliente aceptó.',
        },
        {
          label: 'Pagos y cómo pagarte',
          body: 'Cualquier depósito ya pagado, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: driveway y lavado de casa por $525',
      intro:
        'Trabajo de ejemplo: un negocio de lavado a presión limpia un driveway de 600 pies² y la banqueta del frente, hace un lavado suave de las paredes de una casa de un piso y trata manchas de aceite y óxido en el driveway. No se cobró depósito.',
      lines: [
        {
          description: 'Limpieza del driveway, 600 pies² (limpiador de superficies)',
          quantity: '600 pies²',
          rate: '$0.25',
          amount: '$150.00',
        },
        {
          description: 'Banqueta del frente y escalones, 160 pies²',
          quantity: '160 pies²',
          rate: '$0.25',
          amount: '$40.00',
        },
        {
          description: 'Lavado suave de la casa, un piso',
          quantity: '1 casa',
          rate: '$300.00',
          amount: '$300.00',
        },
        {
          description: 'Tratamiento de manchas de aceite y óxido (driveway)',
          quantity: '1',
          rate: '$35.00',
          amount: '$35.00',
        },
      ],
      total: '$525.00',
      notes:
        'Servicio terminado el 21 de noviembre. Manchas viejas de aceite aclaradas, no eliminadas por completo, como hablamos. Total a pagar: $525.00 antes de la fecha de vencimiento. Paga por Zelle o Venmo (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa los tamaños y precios que acordaste con tu cliente.',
        'Escribir los pies cuadrados de cada superficie plana muestra cómo llegaste al precio y evita preguntas sobre el total.',
        'Si una mancha no salió por completo, anótalo en las notas para que el cliente no se sorprenda.',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito para trabajos de lavado a presión',
      paragraphs: [
        'La mayoría de los lavados de driveway y casa se pagan al terminar. Un depósito tiene sentido en trabajos grandes: estacionamientos comerciales, complejos de varios edificios o una terraza que se lava y luego se pinta, cuando compras tinte o sellador y apartas un día completo.',
        'Escribe el monto del depósito, lo que cubre y qué pasa si la lluvia cambia la fecha cuando el cliente reserva. En trabajos comerciales largos, cobra por etapas con nombre en vez de una sola factura grande al final.',
        'En la factura gratis no hay campo de depósito y las líneas no pueden ser negativas: escribe en las notas de pago el total del trabajo, el depósito recibido (con la fecha) y el saldo, y cobra la línea por el saldo.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace; cuando confirmas el depósito, pasa a la factura y el saldo ya aparece calculado.',
      ],
    },
    changeOrderTips: {
      heading: 'Trabajo extra: superficies agregadas, manchas difíciles, canaletas',
      paragraphs: [
        'Los trabajos crecen en el lugar: el cliente pide que también laves el patio de atrás, la cerca necesita tratamiento contra moho o las canaletas necesitan limpieza. Antes de hacer el trabajo extra, dile al cliente qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Extra aprobado (21 nov): patio de atrás, 220 pies²", en vez de subir el precio de las líneas originales.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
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
    title: 'Plantilla de factura de jardinería y yarda gratis | PaidQuick',
    h1: 'Plantilla de factura de jardinería y yarda gratis',
    lead: 'Cobra la mano de obra, las plantas, el mulch, el borde y el retiro de escombros en líneas separadas, muestra el depósito que ya recibiste y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de jardinería y trabajos de yarda gratis: qué poner, un ejemplo de $1,500 de renovación de jardineras con depósito de $500, consejos de depósito y órdenes de cambio, y la herramienta gratis. Sin registrarte.',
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
        question: '¿Qué debe incluir una factura de jardinería o de trabajos de yarda?',
        answer:
          'La dirección de la propiedad, las fechas o el periodo, las áreas de trabajo (por ejemplo "jardineras del frente"), la frecuencia del servicio, la mano de obra, los materiales con su cantidad, los extras aprobados, el depósito ya pagado y el saldo pendiente.',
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
        question: '¿Qué hago si se mueren plantas después del trabajo?',
        answer:
          'Sigue la garantía de plantas o las instrucciones de cuidado que pusiste en tu acuerdo por escrito. Si reemplazas plantas bajo ese acuerdo, puedes anotarlo en la siguiente factura sin costo; si el cliente pide plantas extra, acuerden el precio primero y agrégalas en una línea nueva con la fecha.',
      },
      {
        question: '¿La plantilla de factura de jardinería es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de jardinería que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    whatToInclude: {
      heading: 'Qué poner en una factura de jardinería',
      items: [
        {
          label: 'Tu negocio y el cliente',
          body: 'Nombre del negocio, teléfono o correo, el nombre del cliente y la dirección de la propiedad donde hiciste el trabajo.',
        },
        {
          label: 'Número de factura, fechas y tipo',
          body: 'Un número de factura, la fecha de emisión, la fecha de vencimiento como fecha de calendario y si es el depósito, un pago de avance, la factura final o un mes de mantenimiento.',
        },
        {
          label: 'El área de trabajo',
          body: 'Qué jardineras, partes de la yarda o lados de la casa cubrió el trabajo, por ejemplo "jardineras del frente junto a la entrada", para que el cliente relacione el cobro con lo que ve.',
        },
        {
          label: 'La mano de obra en su propia línea',
          body: 'La limpieza, el retiro, la siembra y la instalación, como precio por trabajo o por horas si así lo cotizaste.',
        },
        {
          label: 'Materiales con cantidades',
          body: 'Plantas (cantidad y tamaño de maceta), mulch o tierra (yardas cúbicas), borde (pies), grama o sod (paletas o pies cuadrados), cada uno en su propia línea.',
        },
        {
          label: 'Retiro, extras, pagos y cómo pagarte',
          body: 'El retiro de escombros o cargos del basurero, los extras aprobados en líneas con fecha, el depósito ya pagado, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: renovación de jardineras de $1,500 con depósito de $500',
      intro:
        'Trabajo de ejemplo: un jardinero quita los arbustos viejos y la maleza de las jardineras del frente de una casa, siembra 12 arbustos nuevos, esparce mulch nuevo e instala borde. El cliente pagó un depósito de $500 al aprobar la cotización, para cubrir las plantas y el mulch. Esta es la factura final.',
      lines: [
        {
          description:
            'Jardineras del frente: retiro de arbustos viejos y maleza, preparación de tierra (mano de obra)',
          quantity: '1 trabajo',
          rate: '$420.00',
          amount: '$420.00',
        },
        {
          description: 'Arbustos de 3 galones, plantados',
          quantity: '12 plantas',
          rate: '$30.00',
          amount: '$360.00',
        },
        {
          description: 'Mulch, entregado y esparcido',
          quantity: '6 yardas cúbicas',
          rate: '$55.00',
          amount: '$330.00',
        },
        {
          description: 'Borde de jardinera instalado junto a la entrada y el camino',
          quantity: '60 pies',
          rate: '$5.00',
          amount: '$300.00',
        },
        {
          description: 'Retiro de arbustos viejos y escombros',
          quantity: '1 carga',
          rate: '$90.00',
          amount: '$90.00',
        },
      ],
      total: '$1,500.00',
      notes:
        'Total del trabajo: $1,500.00. Depósito recibido al aprobar la cotización: $500.00. Saldo pendiente: $1,000.00 antes de la fecha de vencimiento. Riega los arbustos nuevos todos los días las primeras dos semanas. Paga por Zelle o Venmo (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa el alcance y los precios que acordaste con tu cliente.',
        'En la factura gratis, cobra una línea por el saldo (por ejemplo "Renovación de jardineras: 12 arbustos, 6 yardas de mulch, 60 pies de borde, saldo después del depósito de $500", $1,000) y deja la lista y la cuenta completa en las notas, porque las líneas gratis no pueden ser negativas.',
        'La cantidad de plantas, las yardas de mulch y los pies de borde en sus propias líneas dejan que el cliente compare el trabajo con la cotización sin tener que llamarte.',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito para trabajos de jardinería',
      paragraphs: [
        'En un proyecto de jardinería muchas veces compras plantas, mulch, piedra o grama antes de empezar. Pedir un depósito cuando el cliente aprueba la cotización cubre esos materiales y aparta la fecha en tu calendario. Muchos jardineros lo ponen más o menos al costo de los materiales; usa lo que diga tu acuerdo.',
        'Escribe en la cotización el monto del depósito, lo que cubre y cuándo vence, y di si se devuelve o no si el cliente cancela después de que compraste los materiales. En la factura final, muestra el total del trabajo, el depósito recibido y el saldo pendiente.',
        'El mantenimiento de rutina normalmente se cobra después de las visitas, por visita o por mes, sin depósito. Si un cliente paga una temporada por adelantado, pon en cada factura las fechas que cubre.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace; cuando confirmas que lo recibiste, pasa a la factura y el saldo ya aparece calculado.',
      ],
    },
    changeOrderTips: {
      heading: 'Órdenes de cambio: más plantas, otra jardinera, una segunda carga',
      paragraphs: [
        'En jardinería el trabajo cambia en el lugar: el cliente quiere también la jardinera del lado, escoge una planta más grande, o las raíces viejas llenan un segundo tráiler. Antes de hacer el trabajo extra, dile al cliente qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Cambio aprobado (18 nov): jardinera lateral, 4 arbustos y 2 yardas de mulch", en vez de subir el precio de las líneas originales.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
    relatedTrades: ['cuidado-de-cesped', 'limpieza-de-piscinas'],
    priceContext:
      'Precios de ejemplo solamente. El tamaño del jardín, el acceso, la temporada, el tamaño de las plantas, los materiales y la ciudad cambian el precio; usa tus propios precios acordados en una factura real.',
  },
  techos: {
    slug: 'techos',
    enSlug: 'roofing',
    trade: 'Techos',
    title: 'Plantilla de factura de techos gratis | PaidQuick',
    h1: 'Plantilla de factura de techos gratis',
    lead: 'Cobra el retiro del techo viejo, las tejas, los tapajuntas, el entablado y el permiso en líneas separadas, muestra los cuadros (squares) y el depósito ya pagado, y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de techos gratis: qué incluir, un ejemplo de $10,450 de techo nuevo por cuadros con depósito de $3,000 y un cambio aprobado de entablado, consejos de depósito y órdenes de cambio, y la herramienta gratis.',
    intro:
      'Una factura de techos debe identificar la propiedad, el área del techo y la etapa del trabajo que cubre. Menciona la cotización firmada o la orden de cambio, muestra las cantidades en cuadros (1 cuadro o "square" = 100 pies cuadrados) o en pies lineales, y pon el retiro, los materiales, los tapajuntas, el entablado y el permiso en líneas separadas. Los artículos claros ayudan al dueño a relacionar el cobro con el alcance acordado.',
    details: [
      'Para una reparación, describe el área afectada y la reparación específica sin dar a entender que una inspección garantiza el desempeño futuro. En un proyecto grande, marca cada factura como el depósito, el avance o el saldo final acordado.',
      'Incluye la dirección del trabajo, el número de factura, la fecha de emisión, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total. Menciona una garantía solo con las palabras y el plazo que de verdad das por escrito, y tu número de licencia donde tu estado lo pida.',
    ],
    lineItems: [
      {
        label: 'Retiro de tejas existentes (1 capa) y desecho, incluye contenedor',
        example: '18 cuadros × $90.00 = $1,620.00',
      },
      {
        label: 'Instalación de tejas arquitectónicas con membrana sintética',
        example: '18 cuadros × $380.00 = $6,840.00',
      },
      {
        label: 'Cambio de goterón (drip edge), botas de tubo y tapajuntas de la chimenea',
        example: '1 techo × $650.00 = $650.00',
      },
      {
        label: 'Instalación de ventilación de cumbrera',
        example: '40 pies × $12.00 = $480.00',
      },
      {
        label: 'Cambio aprobado: reemplazo de entablado podrido (plywood de 1/2 pulgada)',
        example: '6 hojas × $85.00 = $510.00',
      },
      {
        label: 'Permiso de techo (ciudad)',
        example: '1 permiso × $350.00 = $350.00',
      },
    ],
    terms: `Usa el calendario de depósito, avances y pago final del contrato firmado, e indica la etapa que cubre esta factura. Muestra el depósito ya pagado y el saldo pendiente, y pon la fecha de vencimiento acordada. ${OWN_METHODS} Los montos de ejemplo no son una cotización.`,
    faq: [
      {
        question: '¿La factura de techos debe mencionar la cotización?',
        answer:
          'Sí. Incluye la referencia de la cotización, la orden de trabajo o la orden de cambio para relacionar la etapa cobrada con el alcance aprobado.',
      },
      {
        question: '¿Debo cobrar por cuadro (square) en la factura de techos?',
        answer:
          'Para el retiro y las tejas, sí: la mayoría de los techeros cotizan por cuadro (100 pies cuadrados), así que mostrar "18 cuadros × tarifa" deja que el dueño compare la factura con la cotización. Los tapajuntas, la ventilación y el goterón pueden ir por pie lineal o en una línea para todo el techo.',
      },
      {
        question: '¿Cómo cobro el entablado podrido que encontré al quitar el techo?',
        answer:
          'Si puedes, acuerda un precio por hoja en la cotización. Cuando encuentres entablado malo, enséñaselo al dueño (las fotos ayudan), consigue un sí por escrito, aunque sea un mensaje de texto, y cóbralo en su propia línea, por ejemplo "Cambio aprobado: reemplazo de entablado podrido, 6 hojas × $85".',
      },
      {
        question: '¿Cómo describo una factura de avance?',
        answer:
          'Nombra la etapa, el área de trabajo y los materiales que cubre, y muestra el depósito ya pagado, el saldo y la siguiente fecha de vencimiento de tu acuerdo.',
      },
      {
        question: '¿Puedo poner el número de reclamo del seguro en la factura?',
        answer:
          'Sí, si el dueño lo pide: agrega el número de reclamo en las notas y cobra solo el trabajo que hiciste, al precio acordado. Las reglas sobre trabajos de seguro y deducibles cambian según el estado, así que revisa las reglas de tu estado antes de aceptar algo más.',
      },
      {
        question: '¿La plantilla de factura de techos es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de techos que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['contratista-general', 'handyman', 'aire-acondicionado'],
    whatToInclude: {
      heading: 'Qué poner en una factura de techos',
      items: [
        {
          label: 'Tu negocio y el dueño',
          body: 'Nombre del negocio, teléfono o correo, tu número de licencia donde tu estado lo pida, el nombre del dueño y la dirección de la propiedad.',
        },
        {
          label: 'Número de factura, fechas y cotización',
          body: 'Un número de factura, la fecha del trabajo, la fecha de vencimiento y la cotización o contrato firmado que sigue.',
        },
        {
          label: 'El retiro y el techo nuevo, en cuadros',
          body: 'Cuántos cuadros quitaste y cuántas capas, y luego las tejas y la membrana que instalaste, cada una con su cantidad y tarifa.',
        },
        {
          label: 'Tapajuntas, ventilación y bordes',
          body: 'El goterón, las botas de tubo, los tapajuntas y la ventilación de cumbrera en sus propias líneas, para que el dueño vea lo que se cambió y no solo "materiales".',
        },
        {
          label: 'Entablado, permiso y desecho',
          body: 'El entablado reemplazado por hoja (marcado como cambio aprobado si salió al quitar el techo), el permiso, y el contenedor o retiro si no está incluido en el precio del retiro.',
        },
        {
          label: 'Depósito, saldo y cómo pagarte',
          body: 'El depósito o los pagos de avance ya recibidos, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: techo nuevo de $10,450 con un cambio de entablado',
      intro:
        'Trabajo de ejemplo: un techero quita una capa de tejas en una casa de 18 cuadros e instala tejas arquitectónicas. Al quitar el techo, el equipo encuentra 6 hojas de entablado podrido; el dueño aprueba el cambio por mensaje antes del reemplazo. El dueño pagó un depósito de $3,000 al firmar.',
      lines: [
        {
          description: 'Retiro de tejas existentes (1 capa) y desecho, incluye contenedor',
          quantity: '18 cuadros',
          rate: '$90.00',
          amount: '$1,620.00',
        },
        {
          description: 'Instalación de tejas arquitectónicas con membrana sintética',
          quantity: '18 cuadros',
          rate: '$380.00',
          amount: '$6,840.00',
        },
        {
          description: 'Cambio de goterón (drip edge), botas de tubo y tapajuntas de la chimenea',
          quantity: '1 techo',
          rate: '$650.00',
          amount: '$650.00',
        },
        {
          description: 'Instalación de ventilación de cumbrera',
          quantity: '40 pies',
          rate: '$12.00',
          amount: '$480.00',
        },
        {
          description: 'Cambio aprobado: reemplazo de entablado podrido (plywood de 1/2 pulgada)',
          quantity: '6 hojas',
          rate: '$85.00',
          amount: '$510.00',
        },
        {
          description: 'Permiso de techo (ciudad)',
          quantity: '1 permiso',
          rate: '$350.00',
          amount: '$350.00',
        },
      ],
      total: '$10,450.00',
      notes:
        'Total del trabajo: $10,450.00. Depósito recibido al firmar: $3,000.00. Saldo pendiente: $7,450.00 antes de la fecha de vencimiento. Cambio de entablado aprobado por mensaje antes del trabajo. Paga por Zelle o cheque (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa los cuadros, materiales y precios que acordaste con tu cliente.',
        'En la factura gratis, cobra una línea por el saldo (por ejemplo "Techo nuevo según cotización, saldo después de $3,000 de depósito", $7,450) y deja la lista y la cuenta completa en las notas, porque las líneas gratis no pueden ser negativas.',
        'Mostrar los cuadros y el cambio aprobado de entablado en sus propias líneas contesta las dos preguntas que más hacen los dueños: "¿cuánto techo?" y "¿por qué es más que la cotización?"',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito y pagos de avance para techos',
      paragraphs: [
        'Las reparaciones pequeñas normalmente se pagan al terminar. En un techo nuevo muchas veces pides materiales, contenedor y permiso antes de que llegue el equipo, así que muchos techeros piden un depósito al firmar y el saldo al terminar, o agregan un pago de avance en trabajos grandes. Algunos estados limitan cuánto puede cobrar un contratista por adelantado; revisa las reglas de tu estado.',
        'Escribe el monto del depósito, lo que cubre y cuándo vence el saldo en la cotización que firma el dueño, y repítelo en cada factura para que la cuenta sea fácil de seguir.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace; cuando confirmas el depósito, pasa a la factura y el saldo ya aparece calculado.',
      ],
    },
    changeOrderTips: {
      heading: 'Órdenes de cambio: entablado podrido, capas extra, más tapajuntas',
      paragraphs: [
        'Los techos esconden sorpresas hasta que salen las tejas viejas: entablado blando, una segunda capa que nadie mencionó o tapajuntas que hay que cambiar. Pon en tu cotización un precio por hoja o por cuadro para los más probables y, antes de hacer el trabajo extra, dile al dueño qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Cambio aprobado (19 nov): reemplazo de entablado podrido, 6 hojas", en vez de subir el precio de las líneas originales.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
  },
  'aire-acondicionado': {
    slug: 'aire-acondicionado',
    enSlug: 'hvac',
    trade: 'Aire acondicionado y calefacción (HVAC)',
    title: 'Plantilla de factura de aire acondicionado (HVAC) gratis | PaidQuick',
    h1: 'Plantilla de factura de aire acondicionado (HVAC) gratis',
    lead: 'Cobra el equipo, las horas de mano de obra, los materiales de instalación y el permiso en sus propias líneas, pon el trabajo extra que aprobó el cliente en una línea de "Cambio aprobado", muestra el depósito ya pagado y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de aire acondicionado (HVAC) gratis: qué incluir, un ejemplo de $3,130 de la instalación de un minisplit con equipo, horas de mano de obra, kit de instalación, permiso, una bomba de condensado aprobada y depósito de $1,500, consejos de diagnóstico, refrigerante y mantenimiento, y la herramienta gratis.',
    intro:
      'Una factura de HVAC es más clara cuando identifica el sistema que atendiste y el motivo de la visita. Incluye la dirección del servicio, el equipo (marca, modelo y número de serie si los tienes), la fecha de la visita y el trabajo realizado. Separa la visita de diagnóstico, la mano de obra, el equipo, las piezas y el refrigerante, y el trabajo extra que aprobó el cliente, para que entienda el cobro.',
    details: [
      'En una reparación, describe el problema reportado, lo que encontraste y las piezas que instalaste, sin prometer un resultado futuro. En un mantenimiento, nombra la visita y el sistema que cubre. Agrega el número de orden de trabajo si el cliente o el administrador te dio uno.',
      'Muestra el número de factura, las fechas de emisión y vencimiento, el subtotal, el impuesto que aplique y el total. Si el cliente rechazó una reparación recomendada, no la cobres como trabajo hecho; puedes anotarla como "recomendada, no aprobada" en las notas.',
    ],
    lineItems: [
      {
        label:
          'Minisplit sin ductos de 12,000 BTU con bomba de calor (unidad exterior + interior, la compra el contratista)',
        example: '1 sistema × $1,650.00 = $1,650.00',
      },
      {
        label:
          'Mano de obra de instalación: montar unidad interior, colocar unidad exterior, tender tubería y drenaje, vacío, prueba de arranque',
        example: '8 horas × $110.00 = $880.00',
      },
      {
        label:
          'Kit de instalación: tubería de 25 pies, cubierta de tubería, pasamuros, base y soportes',
        example: '1 kit × $295.00 = $295.00',
      },
      {
        label: 'Cambio aprobado: bomba de condensado y 15 pies de manguera de drenaje',
        example: '1 bomba × $185.00 = $185.00',
      },
      {
        label: 'Permiso mecánico (cuota de la ciudad)',
        example: '1 permiso × $120.00 = $120.00',
      },
    ],
    terms: `Las visitas de servicio y reparaciones normalmente se pagan al terminar; las instalaciones y reemplazos muchas veces piden un depósito antes de pedir el equipo. Muestra el depósito ya recibido y el saldo pendiente. ${OWN_METHODS} Los montos de ejemplo no son una cotización.`,
    faq: [
      {
        question: '¿Cobro un cargo por diagnóstico en la factura de HVAC?',
        answer:
          'Solo si lo cotizaste. Ponlo en su propia línea, por ejemplo "Visita de diagnóstico: no enfría". Si lo descuentas de la reparación cuando el cliente dice que sí, dilo en la descripción y pon esa línea en $0 o quítala, porque las líneas de la factura gratis no pueden ser negativas.',
      },
      {
        question: '¿Cómo cobro el refrigerante en una factura de HVAC?',
        answer:
          'Ponlo en su propia línea con el tipo de refrigerante y la cantidad que agregaste, por ejemplo "Refrigerante agregado (R-410A), 2 lb × tu precio por libra". Cobra solo lo que de verdad agregaste y guarda tu propio registro del servicio. La búsqueda o reparación de la fuga va en otra línea.',
      },
      {
        question: '¿Cobro la mano de obra de HVAC por hora o a precio fijo?',
        answer:
          'Usa la forma que cotizaste. Si es por hora, muestra las horas y la tarifa en la línea de mano de obra (por ejemplo 8 horas × $110). Si es precio fijo, nombra el trabajo en la línea, como "Cambio de capacitor, precio fijo", para que el cliente lo compare con tu cotización.',
      },
      {
        question: '¿Cómo facturo un plan de mantenimiento o una revisión de temporada?',
        answer:
          'Nombra la visita y el sistema en la línea, como "Mantenimiento de A/C de primavera, sistema de arriba", y anota lo que recomendaste. En la factura gratis, haz una factura nueva para cada visita. Con PaidQuick Pro, las facturas recurrentes pueden repetir un plan de mantenimiento según un calendario.',
      },
      {
        question: '¿Qué datos del equipo van en una factura de HVAC?',
        answer:
          'La marca, el modelo y el número de serie de la unidad que atendiste o instalaste, y dónde está (por ejemplo "manejadora de aire, ático"). Le ayuda al cliente con los papeles de garantía y a ti en la próxima visita.',
      },
      {
        question: '¿La plantilla de factura de HVAC es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de HVAC que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['plomeria', 'electricista', 'techos'],
    whatToInclude: {
      heading: 'Qué poner en una factura de aire acondicionado (HVAC)',
      items: [
        {
          label: 'Tu negocio y el cliente',
          body: 'Nombre del negocio, teléfono o correo, tu número de licencia de HVAC o mecánica donde tu estado lo pida, el nombre del cliente y la dirección del servicio.',
        },
        {
          label: 'Número de factura, fechas y orden de trabajo',
          body: 'Un número de factura, la fecha de la visita o del trabajo terminado, la fecha de vencimiento y la cotización u orden de trabajo que sigue.',
        },
        {
          label: 'El equipo y lo que encontraste',
          body: 'El sistema o la unidad (marca, modelo y número de serie si los tienes) y dónde está, el problema reportado y lo que encontraste, en palabras sencillas.',
        },
        {
          label: 'Mano de obra, equipo, piezas y refrigerante por separado',
          body: 'La mano de obra como horas × tarifa o un precio fijo con nombre, cada pieza grande o unidad en su línea, y el refrigerante por tipo y cantidad agregada.',
        },
        {
          label: 'Cargos en su propia línea',
          body: 'El diagnóstico, el cargo fuera de horario, el permiso y el desecho del equipo viejo, cada uno en su línea, y solo cuando estaban en tu cotización.',
        },
        {
          label: 'Depósito, saldo y cómo pagarte',
          body: 'El depósito ya recibido, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: instalación de minisplit de $3,130 con una bomba de condensado agregada',
      intro:
        'Trabajo de ejemplo: un cliente quiere aire y calefacción en un garaje que convirtió en oficina. El contratista de HVAC cotiza un minisplit sin ductos de 12,000 BTU con bomba de calor y el cliente paga un depósito de $1,500 para pedir el equipo. El electricista del cliente pone el circuito dedicado y lo cobra aparte. El día de la instalación, el contratista ve que el drenaje del condensado no puede bajar hacia afuera, se lo enseña al cliente, le cotiza $185 por una bomba de condensado y manguera extra, y consigue un sí por mensaje antes de hacerlo. El permiso mecánico de la ciudad estaba cotizado en su propia línea.',
      lines: [
        {
          description:
            'Minisplit sin ductos de 12,000 BTU con bomba de calor (unidad exterior + interior, la compra el contratista)',
          quantity: '1 sistema',
          rate: '$1,650.00',
          amount: '$1,650.00',
        },
        {
          description:
            'Mano de obra de instalación: montar unidad interior, colocar unidad exterior, tender tubería y drenaje, vacío, prueba de arranque',
          quantity: '8 horas',
          rate: '$110.00',
          amount: '$880.00',
        },
        {
          description:
            'Kit de instalación: tubería de 25 pies, cubierta de tubería, pasamuros, base y soportes',
          quantity: '1 kit',
          rate: '$295.00',
          amount: '$295.00',
        },
        {
          description: 'Cambio aprobado: bomba de condensado y 15 pies de manguera de drenaje',
          quantity: '1 bomba',
          rate: '$185.00',
          amount: '$185.00',
        },
        {
          description: 'Permiso mecánico (cuota de la ciudad)',
          quantity: '1 permiso',
          rate: '$120.00',
          amount: '$120.00',
        },
      ],
      total: '$3,130.00',
      notes:
        'Total del trabajo: $3,130.00. Depósito recibido para pedir el equipo: $1,500.00. Saldo pendiente: $1,630.00 antes de la fecha de vencimiento. Bomba de condensado aprobada por mensaje antes del trabajo. Circuito eléctrico dedicado por el electricista del cliente, cobrado aparte. Modelo y números de serie de las unidades y papeles de garantía del fabricante entregados al cliente. Paga por Zelle o Venmo (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa el equipo, las horas y los precios que acordaste con tu cliente, y agrega la línea del permiso solo si lo sacaste.',
        'En la factura gratis, cobra una línea por el saldo (por ejemplo "Instalación de minisplit según cotización, saldo después de $1,500 de depósito", $1,630) y deja la lista y la cuenta completa en las notas, porque las líneas gratis no pueden ser negativas.',
        'Poner la bomba de condensado en su propia línea de "Cambio aprobado", en vez de sumarla a la mano de obra, le muestra al cliente exactamente qué cambió y cuándo lo aprobó.',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito para trabajos de HVAC',
      paragraphs: [
        'La mayoría de las visitas de servicio y reparaciones, como un capacitor o una línea de drenaje tapada, se pagan al terminar. En instalaciones y reemplazos, como un minisplit, un condensador nuevo o un sistema completo, muchos contratistas de HVAC piden un depósito que cubre el equipo antes de pedirlo, y el saldo cuando el sistema funciona y el trabajo está terminado. Algunos estados limitan cuánto puede cobrar un contratista por adelantado; revisa las reglas de tu estado.',
        'Escribe el monto del depósito, lo que cubre y cuándo vence el saldo en la cotización que aprueba el cliente, y repítelo en la factura para que la cuenta sea fácil de seguir.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace; cuando confirmas el depósito, pasa a la factura y el saldo ya aparece calculado.',
      ],
    },
    changeOrderTips: {
      heading:
        'Órdenes de cambio: problemas de drenaje, tubería extra, una pieza que falla al arrancar',
      paragraphs: [
        'Los trabajos de HVAC cambian cuando estás en el sitio: el drenaje del condensado no tiene salida, la tubería es más larga de lo que mediste, o otra pieza falla cuando vuelves a arrancar el sistema. Antes de hacer el trabajo extra, dile al cliente qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Cambio aprobado (14 dic): bomba de condensado y 15 pies de manguera de drenaje", en vez de subir las horas o las piezas de las líneas originales.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
  },
  plomeria: {
    slug: 'plomeria',
    enSlug: 'plumbing',
    trade: 'Plomería',
    title: 'Plantilla de factura de plomería gratis | PaidQuick',
    h1: 'Plantilla de factura de plomería gratis',
    lead: 'Cobra la visita, la mano de obra, las piezas y el permiso en sus propias líneas, pon el trabajo extra que aprobó el cliente en una línea de "Cambio aprobado", muestra el depósito ya pagado y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de plomería gratis: qué incluir, un ejemplo de $2,210 del cambio de un calentador de agua con visita, horas de mano de obra, piezas, permiso, una válvula de cierre aprobada y depósito de $600, consejos de depósito y órdenes de cambio, y la herramienta gratis.',
    intro:
      'Una factura de plomería debe decirle al cliente qué accesorio o tubería atendiste y qué trabajo hiciste. Anota la fecha de la visita y la dirección, y separa el diagnóstico, la mano de obra, las piezas de reemplazo y el trabajo adicional aprobado. Si el trabajo cubrió más de un problema, usa una línea para cada uno para que el total sea fácil de revisar.',
    details: [
      'En un reemplazo, identifica el accesorio o la pieza y si el cliente lo compró. Describe el acceso o el trabajo adicional solo cuando fue parte del alcance aprobado. Una nota en palabras sencillas sirve más que un código de servicio sin explicación.',
      'Incluye la referencia de la orden de trabajo si existe, el número de factura, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total. Mantén cualquier garantía o servicio futuro igual a lo que dice tu acuerdo real.',
    ],
    lineItems: [
      {
        label: 'Visita de servicio y diagnóstico de la fuga',
        example: '1 visita × $95.00 = $95.00',
      },
      {
        label: 'Calentador de agua a gas de 50 galones (lo compra el plomero)',
        example: '1 calentador × $1,150.00 = $1,150.00',
      },
      {
        label:
          'Quitar el calentador viejo, instalar el nuevo, conectar gas y agua, probar (mano de obra)',
        example: '4 horas × $125.00 = $500.00',
      },
      {
        label:
          'Kit de instalación: tanque de expansión, conectores flexibles, piezas de ventilación',
        example: '1 kit × $185.00 = $185.00',
      },
      {
        label: 'Cambio aprobado: reemplazar válvula de cierre de agua fría corroída',
        example: '1 válvula × $140.00 = $140.00',
      },
      {
        label: 'Permiso para calentador de agua (cuota de la ciudad)',
        example: '1 permiso × $80.00 = $80.00',
      },
      {
        label: 'Retirar y desechar el calentador viejo',
        example: '1 retiro × $60.00 = $60.00',
      },
    ],
    terms: `Las reparaciones pequeñas normalmente se pagan al terminar; los trabajos grandes, como un calentador de agua o cambiar tubería, muchas veces piden un depósito antes de comprar el equipo. Muestra el depósito ya recibido y el saldo pendiente. ${OWN_METHODS} Los montos de ejemplo no son una cotización.`,
    faq: [
      {
        question: '¿Pongo un cargo por visita en la factura de plomería?',
        answer:
          'Solo si lo cotizaste. Ponlo en su propia línea, por ejemplo "Visita de servicio y diagnóstico de la fuga". Si no lo cobras cuando el cliente aprueba la reparación, dilo en la descripción y pon esa línea en $0 o quítala, porque las líneas de la factura gratis no pueden ser negativas.',
      },
      {
        question: '¿Cobro la mano de obra de plomería por hora o a precio fijo?',
        answer:
          'Usa la forma que cotizaste. Si es por hora, muestra las horas y la tarifa en la línea de mano de obra (por ejemplo 4 horas × $125). Si es precio fijo, nombra el trabajo en la línea, como "Cambiar llave de la cocina, precio fijo", para que el cliente lo compare con tu cotización.',
      },
      {
        question: '¿Cómo pongo las piezas en una factura de plomería?',
        answer:
          'Dale a cada pieza grande su propia línea con su tamaño o modelo, como el calentador de agua o una válvula de cierre, y junta las conexiones pequeñas en una línea de materiales o kit de instalación. Muestra el precio que le cobras al cliente; no tienes que mostrar lo que te costó.',
      },
      {
        question: '¿Cómo agrego un cargo de emergencia o fuera de horario?',
        answer:
          'Ponlo en su propia línea, por ejemplo "Visita fuera de horario, sábado 9 PM", y cóbralo solo si le dijiste la tarifa al cliente antes de ir. Deja el resto del trabajo en las líneas normales para que el cargo extra se vea claro.',
      },
      {
        question: '¿Los accesorios que compró el cliente deben aparecer en la factura?',
        answer:
          'Sí. Anota que el cliente compró el accesorio y pon la mano de obra de instalación u otro trabajo acordado por separado.',
      },
      {
        question: '¿La plantilla de factura de plomería es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de plomería que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['aire-acondicionado', 'handyman', 'contratista-general'],
    whatToInclude: {
      heading: 'Qué poner en una factura de plomería',
      items: [
        {
          label: 'Tu negocio y el cliente',
          body: 'Nombre del negocio, teléfono o correo, tu número de licencia de plomería donde tu estado lo pida, el nombre del cliente y la dirección del servicio.',
        },
        {
          label: 'Número de factura, fechas y orden de trabajo',
          body: 'Un número de factura, la fecha de la visita o del trabajo terminado, la fecha de vencimiento y la cotización u orden de trabajo que sigue.',
        },
        {
          label: 'Qué atendiste y dónde',
          body: 'El accesorio, drenaje o tubería y dónde está (por ejemplo "calentador de agua, garaje" o "drenaje del fregadero de la cocina"), y lo que encontraste, en palabras sencillas.',
        },
        {
          label: 'Mano de obra y piezas por separado',
          body: 'La mano de obra como horas × tarifa o un precio fijo con nombre, y cada pieza grande con su tamaño o modelo. Las conexiones pequeñas pueden ir juntas en una línea de materiales.',
        },
        {
          label: 'Cargos en su propia línea',
          body: 'La visita, el cargo fuera de horario, el permiso y el desecho, cada uno en su línea, y solo cuando estaban en tu cotización.',
        },
        {
          label: 'Depósito, saldo y cómo pagarte',
          body: 'El depósito ya recibido, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: cambio de calentador de agua de $2,210 con una válvula agregada',
      intro:
        'Trabajo de ejemplo: un cliente llama porque hay agua debajo de un calentador de agua a gas de 12 años en el garaje. El plomero encuentra que el tanque mismo tiene fuga, cotiza el cambio por un calentador a gas de 50 galones y el cliente paga un depósito de $600 para recoger el calentador en la tienda de suministros. El día de la instalación, el plomero ve que la válvula de cierre del agua fría está corroída y gotea. Se la enseña al cliente, le cotiza $140 para cambiarla y consigue un sí por mensaje antes de hacerlo. El permiso de la ciudad estaba cotizado en su propia línea.',
      lines: [
        {
          description: 'Visita de servicio y diagnóstico de la fuga',
          quantity: '1 visita',
          rate: '$95.00',
          amount: '$95.00',
        },
        {
          description: 'Calentador de agua a gas de 50 galones (lo compra el plomero)',
          quantity: '1 calentador',
          rate: '$1,150.00',
          amount: '$1,150.00',
        },
        {
          description:
            'Quitar el calentador viejo, instalar el nuevo, conectar gas y agua, probar (mano de obra)',
          quantity: '4 horas',
          rate: '$125.00',
          amount: '$500.00',
        },
        {
          description:
            'Kit de instalación: tanque de expansión, conectores flexibles, piezas de ventilación',
          quantity: '1 kit',
          rate: '$185.00',
          amount: '$185.00',
        },
        {
          description: 'Cambio aprobado: reemplazar válvula de cierre de agua fría corroída',
          quantity: '1 válvula',
          rate: '$140.00',
          amount: '$140.00',
        },
        {
          description: 'Permiso para calentador de agua (cuota de la ciudad)',
          quantity: '1 permiso',
          rate: '$80.00',
          amount: '$80.00',
        },
        {
          description: 'Retirar y desechar el calentador viejo',
          quantity: '1 retiro',
          rate: '$60.00',
          amount: '$60.00',
        },
      ],
      total: '$2,210.00',
      notes:
        'Total del trabajo: $2,210.00. Depósito recibido para comprar el calentador: $600.00. Saldo pendiente: $1,610.00 antes de la fecha de vencimiento. Cambio de la válvula de cierre aprobado por mensaje antes del trabajo. Papeles de garantía del fabricante del calentador nuevo entregados al cliente. Paga por Zelle o Venmo (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa las piezas, las horas y los precios que acordaste con tu cliente, y agrega la línea del permiso solo si lo sacaste.',
        'En la factura gratis, cobra una línea por el saldo (por ejemplo "Cambio de calentador según cotización, saldo después de $600 de depósito", $1,610) y deja la lista y la cuenta completa en las notas, porque las líneas gratis no pueden ser negativas.',
        'Poner la válvula en su propia línea de "Cambio aprobado", en vez de sumarla a la mano de obra, le muestra al cliente exactamente qué cambió y cuándo lo aprobó.',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito para trabajos de plomería',
      paragraphs: [
        'La mayoría de las reparaciones pequeñas, como un tapón o una llave que gotea, se pagan al terminar. En trabajos grandes, como un calentador de agua, cambiar tubería o trabajo en la línea de drenaje, muchos plomeros piden un depósito que cubre el equipo antes de comprarlo, y el saldo cuando el trabajo pasa la inspección o se termina. Algunos estados limitan cuánto puede cobrar un contratista por adelantado; revisa las reglas de tu estado.',
        'Escribe el monto del depósito, lo que cubre y cuándo vence el saldo en la cotización que aprueba el cliente, y repítelo en la factura para que la cuenta sea fácil de seguir.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace; cuando confirmas el depósito, pasa a la factura y el saldo ya aparece calculado.',
      ],
    },
    changeOrderTips: {
      heading: 'Órdenes de cambio: válvulas corroídas, fugas escondidas, un accesorio extra',
      paragraphs: [
        'Los trabajos de plomería cambian cuando abres: una válvula de cierre se deshace al girarla, una tubería de drenaje detrás de la pared está rota, o el cliente te pide cambiar otra llave ya que estás ahí. Antes de hacer el trabajo extra, dile al cliente qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Cambio aprobado (9 dic): reemplazar válvula de cierre de agua fría corroída", en vez de subir las horas o las piezas de las líneas originales.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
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
    h1: 'Plantilla de factura de electricista gratis',
    lead: 'Cobra la visita, la mano de obra, los aparatos, los materiales y el permiso en una sola factura clara, pon cómo te paga el cliente y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de electricista gratis: qué incluir, un ejemplo de $1,240 de luces y tomacorrientes de cocina con depósito, consejos de permisos y cambios, y la herramienta gratis.',
    intro:
      'Una factura de electricista debe decirle al cliente en qu\u00e9 circuitos, l\u00e1mparas o aparatos trabajaste y qu\u00e9 qued\u00f3 hecho. Pon la direcci\u00f3n del servicio y la fecha de la visita arriba, y separa la visita, la mano de obra aprobada, las l\u00e1mparas o aparatos y los materiales como cable, breakers o cajas. Si el trabajo incluy\u00f3 un permiso o una inspecci\u00f3n, ponlo en su propia l\u00ednea.',
    details: [
      'Para una reparaci\u00f3n, describe el problema y el trabajo hecho en palabras sencillas, por ejemplo "cambio de breaker de 20A que se disparaba en la cocina". Para una instalaci\u00f3n, nombra la l\u00e1mpara o el aparato y el cuarto para que el cliente relacione cada l\u00ednea con el trabajo.',
      'Incluye el nombre de tu negocio, tu n\u00famero de licencia si tu estado lo exige en las facturas, el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el subtotal, el impuesto que aplique y el total. No pongas como hecho un trabajo que el cliente rechaz\u00f3.',
    ],
    lineItems: [
      {
        label: 'Visita de servicio: diagnóstico del circuito GFCI de la cocina que se bota',
        example: '1 visita × $95.00 = $95.00',
      },
      {
        label: 'Instalación de luces LED empotradas, cocina (mano de obra)',
        example: '4 luces × $145.00 = $580.00',
      },
      {
        label: 'Cambio de tomacorrientes de la barra por GFCI (mano de obra)',
        example: '3 tomacorrientes × $85.00 = $255.00',
      },
      {
        label: 'Materiales: luces LED, tomacorrientes GFCI, cable, cajas, conectores',
        example: '1 lote × $160.00 = $160.00',
      },
      {
        label: 'Permiso eléctrico (lo que cobró la ciudad)',
        example: '1 permiso × $150.00 = $150.00',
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
      {
        question: '¿Tengo que poner mi número de licencia en la factura?',
        answer:
          'Muchos estados piden que los contratistas eléctricos pongan su número de licencia en facturas, cotizaciones o anuncios, y otros no. Revisa con la junta de licencias de tu estado y agrégalo a los datos de tu negocio si aplica.',
      },
      {
        question: '¿La mano de obra y los materiales van separados?',
        answer:
          'Sí, cuando los dos son parte del trabajo. Las líneas separadas muestran lo que pagó el cliente y facilitan contestar preguntas sobre el precio de un aparato o lámpara.',
      },
      {
        question: '¿Cómo cobro una visita que termina en un trabajo más grande?',
        answer:
          'Deja la visita o el diagnóstico en su propia línea y agrega abajo la reparación o instalación aprobada. Si el cliente aprobó el trabajo grande en el lugar, anota la fecha en que aceptó.',
      },
      {
        question: '¿La plantilla de factura de electricista es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de electricista que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['aire-acondicionado', 'handyman'],
    whatToInclude: {
      heading: 'Qué poner en una factura de electricista',
      items: [
        {
          label: 'Tu negocio, licencia y el cliente',
          body: 'Nombre del negocio, teléfono o correo, tu número de licencia si tu estado lo pide, el nombre del cliente y la dirección del servicio.',
        },
        {
          label: 'Número de factura, fechas y cotización',
          body: 'Un número de factura, la fecha de emisión, la fecha del trabajo, la fecha de vencimiento y la cotización que sigue si mandaste una.',
        },
        {
          label: 'Visita o diagnóstico',
          body: 'El cobro de visita o diagnóstico en su propia línea, con el problema que reportó el cliente, como "GFCI de la cocina se bota".',
        },
        {
          label: 'Mano de obra por tarea y cuarto',
          body: 'Una línea por tarea: instalar 4 luces empotradas en la cocina, cambiar 3 tomacorrientes de la barra por GFCI. Cantidad por precio muestra la cuenta.',
        },
        {
          label: 'Materiales y permiso',
          body: 'Aparatos, lámparas, cable y cajas en una línea de materiales, y el permiso o la inspección en su propia línea por lo que cobró la ciudad.',
        },
        {
          label: 'Depósito, saldo y cómo pagarte',
          body: 'Cualquier depósito ya pagado, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: luces y tomacorrientes de cocina por $1,240',
      intro:
        'Trabajo de ejemplo: un electricista atiende una llamada por un circuito de la cocina que se bota y, con la aprobación del dueño, instala cuatro luces LED empotradas y cambia tres tomacorrientes de la barra por GFCI. Se sacó permiso. El dueño pagó un depósito de $400 al aprobar la cotización.',
      lines: [
        {
          description: 'Visita de servicio: diagnóstico del circuito GFCI de la cocina que se bota',
          quantity: '1 visita',
          rate: '$95.00',
          amount: '$95.00',
        },
        {
          description: 'Instalación de luces LED empotradas, cocina (mano de obra)',
          quantity: '4 luces',
          rate: '$145.00',
          amount: '$580.00',
        },
        {
          description: 'Cambio de tomacorrientes de la barra por GFCI (mano de obra)',
          quantity: '3 tomacorrientes',
          rate: '$85.00',
          amount: '$255.00',
        },
        {
          description: 'Materiales: luces LED, tomacorrientes GFCI, cable, cajas, conectores',
          quantity: '1 lote',
          rate: '$160.00',
          amount: '$160.00',
        },
        {
          description: 'Permiso eléctrico (lo que cobró la ciudad)',
          quantity: '1 permiso',
          rate: '$150.00',
          amount: '$150.00',
        },
      ],
      total: '$1,240.00',
      notes:
        'Total del trabajo: $1,240.00. Depósito recibido al aprobar la cotización: $400.00. Saldo pendiente: $840.00 antes de la fecha de vencimiento. Permiso e inspección final en archivo. Paga por Zelle o Venmo (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa el trabajo y los precios que acordaste con tu cliente.',
        'En la factura gratis, cobra una línea por el saldo (por ejemplo "Luces y tomacorrientes de cocina, saldo después de $400 de depósito", $840) y deja la lista y la cuenta completa en las notas, porque las líneas gratis no pueden ser negativas.',
        'Cobra el permiso por lo que cobró la ciudad, en su propia línea, para que no se mezcle con tu mano de obra.',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito para trabajos eléctricos',
      paragraphs: [
        'Las reparaciones pequeñas y las visitas normalmente se pagan al terminar. Un depósito tiene sentido en instalaciones y mejoras donde compras lámparas, un panel o un cargador de auto antes del trabajo, o apartas un día completo: cubre esos materiales y aparta la fecha.',
        'Escribe en la cotización el monto del depósito, lo que cubre y cuándo se paga antes de pedir las piezas. Algunos estados limitan cuánto puede cobrar por adelantado un contratista en trabajos de mejoras del hogar; revisa las reglas de tu estado.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace; cuando confirmas el depósito, pasa a la factura y el saldo ya aparece calculado.',
      ],
    },
    changeOrderTips: {
      heading: 'Órdenes de cambio: aparatos extra, cambios por código, sorpresas en la pared',
      paragraphs: [
        'Los trabajos eléctricos cambian cuando se abren las paredes: el cliente agrega dos luces más, un circuito viejo hay que ponerlo al código o la caja que pensabas usar no está. Antes de hacer el trabajo extra, dile al cliente qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Cambio aprobado (18 nov): dimmer para las luces empotradas", en vez de subir el precio de las líneas originales.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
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
    relatedTrades: ['remodelacion', 'handyman', 'pintura'],
    priceContext:
      'Precios de ejemplo solamente. El tamaño del proyecto, los materiales, los permisos, los subcontratistas y la zona cambian el precio; usa los precios de tu contrato firmado.',
  },
  remodelacion: {
    slug: 'remodelacion',
    enSlug: 'remodeling',
    trade: 'Remodelación',
    title: 'Plantilla de factura de remodelación gratis | PaidQuick',
    h1: 'Plantilla de factura de remodelación gratis',
    lead: 'Cobra la demolición, los gabinetes, la encimera, el azulejo, lo que el cliente escogió con su asignación, el trabajo de subcontratistas y el permiso en sus propias líneas, pon el trabajo extra que aprobó el cliente en una línea de "Cambio aprobado", muestra el depósito y los pagos de avance ya recibidos y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de remodelación gratis: qué incluir, un ejemplo de $14,270 de la remodelación de una cocina con gabinetes por pie lineal, encimera por pie cuadrado, una asignación para azulejo, un cambio aprobado de luces, depósito de $4,000 y pago de avance de $5,000, consejos de asignaciones y pagos por etapas, y la herramienta gratis.',
    intro:
      'Una factura de remodelación tiene que mostrar mucho trabajo de una forma que el cliente pueda comparar con el contrato. Incluye la dirección de la obra, el contrato o la cotización que sigue y los cuartos o etapas que cubre. Separa el trabajo en demolición, cada oficio o material grande (gabinetes, encimeras, azulejo, pisos, accesorios), el trabajo de subcontratistas, los permisos, lo que el cliente escogió con sus asignaciones y los cambios aprobados, en vez de una sola línea de "remodelación de cocina".',
    details: [
      'Si el contrato tiene asignaciones (allowances), muestra lo que el cliente escogió y cuánto costó, y pon el monto de la asignación al lado para que la diferencia se vea fácil. Nombra el trabajo subcontratado (plomería, electricidad) en sus propias líneas, porque tú eres quien se lo cobra al cliente.',
      'Muestra el número de factura, las fechas de emisión y vencimiento, el monto original del contrato, los cambios aprobados, los pagos ya recibidos y el saldo pendiente. En un trabajo que se paga por etapas, di qué pago es esta factura, por ejemplo "Pago de avance 2 de 3: gabinetes instalados".',
    ],
    lineItems: [
      {
        label: 'Demolición y retiro de escombros: quitar gabinetes, encimera y salpicadero viejos',
        example: '1 trabajo × $1,150.00 = $1,150.00',
      },
      {
        label: 'Gabinetes suministrados e instalados, bajos y de pared, según el diseño aprobado',
        example: '22 pies lineales × $310.00 = $6,820.00',
      },
      {
        label:
          'Encimera de cuarzo: plantilla, fabricación e instalación, con corte para el fregadero',
        example: '42 pies cuadrados × $85.00 = $3,570.00',
      },
      {
        label: 'Instalación de azulejo del salpicadero (mano de obra y materiales de colocación)',
        example: '30 pies cuadrados × $28.00 = $840.00',
      },
      {
        label: 'Azulejo del salpicadero escogido por el cliente (asignación $450; selección $620)',
        example: '1 selección × $620.00 = $620.00',
      },
      {
        label: 'Plomería (subcontratada): reconectar fregadero, llave, triturador y lavaplatos',
        example: '1 trabajo × $480.00 = $480.00',
      },
      {
        label: 'Cambio aprobado: luces LED debajo de los gabinetes con interruptor nuevo',
        example: '3 luces × $180.00 = $540.00',
      },
      {
        label: 'Permiso de construcción (cuota de la ciudad)',
        example: '1 permiso × $250.00 = $250.00',
      },
    ],
    terms: `Las remodelaciones normalmente se pagan por etapas que el contrato firmado explica: un depósito, uno o más pagos de avance ligados a etapas terminadas y el saldo al final. Muestra cada pago ya recibido y el saldo pendiente. ${OWN_METHODS} Los montos de ejemplo no son una cotización.`,
    faq: [
      {
        question: '¿Cómo facturo los pagos de avance de una remodelación?',
        answer:
          'Manda una factura por cada etapa de tu contrato y nómbrala en la factura, por ejemplo "Pago de avance 2 de 3: gabinetes instalados", $5,000. La factura final pone todo el trabajo y muestra en las notas el depósito y los pagos de avance ya recibidos, para que el saldo sea fácil de revisar. Con PaidQuick Pro, los pagos parciales se llevan en una sola factura y el saldo se actualiza cuando confirmas cada pago.',
      },
      {
        question: '¿Cómo muestro una asignación (allowance) en la factura de remodelación?',
        answer:
          'Pon lo que escogió el cliente en su propia línea con su precio y escribe la asignación al lado, como "Azulejo del salpicadero escogido por el cliente (asignación $450; selección $620)". Si la selección costó menos que la asignación, cobra el precio menor y dilo en las notas. Las líneas de la factura gratis no pueden ser negativas, así que no agregues una línea de crédito.',
      },
      {
        question: '¿El trabajo de los subcontratistas va en mi factura de remodelación?',
        answer:
          'Sí, si es parte de tu contrato con el cliente. Ponlo en su propia línea por oficio, por ejemplo "Plomería (subcontratada): reconectar fregadero, llave, triturador y lavaplatos". Tu subcontratista te cobra a ti; tú le cobras al cliente.',
      },
      {
        question: '¿Cobro los materiales al costo o con ganancia?',
        answer:
          'Cóbralos como dice tu contrato. En un contrato de precio fijo, muestra el precio acordado de cada parte del trabajo. En un contrato de costo más ganancia (cost-plus), muestra el costo del material y tu ganancia o cargo como los describe el contrato, y guarda los recibos del proveedor por si el cliente los pide.',
      },
      {
        question: '¿Cuándo mando la factura final de la remodelación?',
        answer:
          'Cuando el trabajo del contrato está terminado, normalmente después de un recorrido final con el cliente. Si queda un detalle pequeño pendiente, anótalo en las notas con la fecha en que lo harás, y solo retén dinero por eso si tu contrato lo dice.',
      },
      {
        question: '¿La plantilla de factura de remodelación es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de remodelación que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['contratista-general', 'pisos', 'plomeria'],
    whatToInclude: {
      heading: 'Qué poner en una factura de remodelación',
      items: [
        {
          label: 'Tu negocio y el cliente',
          body: 'Nombre del negocio, teléfono o correo, tu número de licencia de contratista donde tu estado lo pida, el nombre del cliente y la dirección de la obra.',
        },
        {
          label: 'Número de factura, fechas y el contrato que sigue',
          body: 'Un número de factura, la fecha de emisión, la fecha de vencimiento, el número del contrato o la cotización, y qué pago es (depósito, pago de avance 2 de 3, final).',
        },
        {
          label: 'El trabajo por etapa u oficio',
          body: 'Demolición, gabinetes, encimeras, azulejo, pisos y accesorios en líneas separadas, con la unidad con la que cotizaste (pies lineales, pies cuadrados, piezas) para que el cliente los compare con el contrato.',
        },
        {
          label: 'Asignaciones y trabajo subcontratado',
          body: 'Cada selección del cliente con el monto de la asignación al lado, y la plomería o electricidad subcontratada en sus propias líneas con nombre.',
        },
        {
          label: 'Cambios aprobados y permisos',
          body: 'Cada cambio que aprobó el cliente en su propia línea de "Cambio aprobado" con fecha, y el permiso en su línea si lo sacaste.',
        },
        {
          label: 'Pagos recibidos, saldo y cómo pagarte',
          body: 'El depósito y los pagos de avance ya recibidos, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading:
        'Ejemplo: remodelación de cocina de $14,270 con asignación de azulejo y un cambio de luces aprobado',
      intro:
        'Trabajo de ejemplo: un cliente contrata a un remodelador para cambiar los gabinetes, la encimera y el salpicadero de una cocina pequeña. El contrato firmado pide un depósito de $4,000 para pedir los gabinetes, un pago de avance de $5,000 cuando los gabinetes están instalados y el saldo al terminar. Incluye una asignación de $450 para el azulejo del salpicadero; el cliente escoge un azulejo de $620 y aprueba la diferencia antes de pedirlo. A medio trabajo, el cliente pide luces debajo de los gabinetes; el remodelador le cotiza $540 por tres luces LED con un interruptor nuevo y consigue un sí por escrito antes de hacerlo. La reconexión de plomería la hace el plomero subcontratado del remodelador y el permiso de la ciudad estaba cotizado en su propia línea.',
      lines: [
        {
          description:
            'Demolición y retiro de escombros: quitar gabinetes, encimera y salpicadero viejos',
          quantity: '1 trabajo',
          rate: '$1,150.00',
          amount: '$1,150.00',
        },
        {
          description:
            'Gabinetes suministrados e instalados, bajos y de pared, según el diseño aprobado',
          quantity: '22 pies lineales',
          rate: '$310.00',
          amount: '$6,820.00',
        },
        {
          description:
            'Encimera de cuarzo: plantilla, fabricación e instalación, con corte para el fregadero',
          quantity: '42 pies cuadrados',
          rate: '$85.00',
          amount: '$3,570.00',
        },
        {
          description:
            'Instalación de azulejo del salpicadero (mano de obra y materiales de colocación)',
          quantity: '30 pies cuadrados',
          rate: '$28.00',
          amount: '$840.00',
        },
        {
          description:
            'Azulejo del salpicadero escogido por el cliente (asignación $450; selección $620)',
          quantity: '1 selección',
          rate: '$620.00',
          amount: '$620.00',
        },
        {
          description:
            'Plomería (subcontratada): reconectar fregadero, llave, triturador y lavaplatos',
          quantity: '1 trabajo',
          rate: '$480.00',
          amount: '$480.00',
        },
        {
          description: 'Cambio aprobado: luces LED debajo de los gabinetes con interruptor nuevo',
          quantity: '3 luces',
          rate: '$180.00',
          amount: '$540.00',
        },
        {
          description: 'Permiso de construcción (cuota de la ciudad)',
          quantity: '1 permiso',
          rate: '$250.00',
          amount: '$250.00',
        },
      ],
      total: '$14,270.00',
      notes:
        'Total del trabajo: $14,270.00 (contrato original $13,560.00 + $170.00 de azulejo sobre la asignación + $540.00 del cambio de luces aprobado). Depósito recibido al firmar: $4,000.00. Pago de avance recibido con los gabinetes instalados: $5,000.00. Saldo pendiente: $5,270.00 antes de la fecha de vencimiento. Selección de azulejo y cambio de luces aprobados por escrito antes del trabajo. Paga por Zelle o Venmo (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa el alcance, las unidades y los precios de tu contrato firmado, y agrega la línea del permiso solo si lo sacaste.',
        'En la factura gratis, cobra una línea por el saldo (por ejemplo "Remodelación de cocina según contrato, saldo después de $9,000 recibidos", $5,270) y deja la lista y la cuenta completa en las notas, porque las líneas gratis no pueden ser negativas.',
        'Escribir la asignación al lado de la línea del azulejo, y poner las luces en su propia línea de "Cambio aprobado", le muestra al cliente exactamente por qué el total cambió del precio del contrato.',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito y pagos de avance para remodelaciones',
      paragraphs: [
        'La mayoría de las remodelaciones se pagan por etapas: un depósito al firmar que cubre pedir materiales como los gabinetes, pagos de avance ligados a etapas claras (gabinetes instalados, inspección aprobada) y el saldo al terminar. Liga cada pago a algo que el cliente pueda ver terminado, no solo a una fecha. Algunos estados limitan cuánto puede cobrar un contratista por adelantado; revisa las reglas de tu estado.',
        'Escribe el calendario de pagos en el contrato que firma el cliente y repítelo en cada factura: el monto del contrato, lo que ya se pagó y para qué es esta factura.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace, y los pagos parciales se llevan en la factura; cada pago cuenta cuando confirmas que lo recibiste, y el saldo se actualiza.',
      ],
    },
    changeOrderTips: {
      heading: 'Órdenes de cambio: pedidos nuevos, daños escondidos, selecciones más caras',
      paragraphs: [
        'Las remodelaciones cambian cuando se abren las paredes y el cliente ve cómo queda el cuarto: pide luces o un contacto extra, aparece madera podrida detrás del fregadero, o escoge un azulejo más caro que la asignación. Antes de hacer el trabajo extra o pedir el material, dile al cliente qué es, cuánto cuesta y cómo cambia el calendario, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, pon cada cambio en su propia línea con fecha, por ejemplo "Cambio aprobado (10 dic): luces LED debajo de los gabinetes con interruptor nuevo", en vez de subir el precio de las líneas originales. Muestra el monto original del contrato y el nuevo total para que la cuenta sea fácil de seguir.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
  },
  'servicio-de-arboles': {
    slug: 'servicio-de-arboles',
    enSlug: 'tree-service',
    trade: 'Servicio de \u00e1rboles',
    title: 'Plantilla de factura de servicio de árboles gratis | PaidQuick',
    h1: 'Plantilla de factura de servicio de árboles gratis',
    lead: 'Cobra cada remoción, poda, tocón y retiro de ramas en su propia línea, describe cada árbol para que el cliente lo revise y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de servicio de árboles gratis: qué incluir, un ejemplo de $1,700 de remoción, poda y tocón con depósito, consejos para trabajo de tormenta y extras, y la herramienta gratis.',
    intro:
      'Una factura de servicio de \u00e1rboles debe identificar cada \u00e1rbol o zona que trabajaste y lo que hiciste. Anota la direcci\u00f3n y la fecha del trabajo, y pon por separado la poda, la remoci\u00f3n, la molienda de tocones y el retiro de ramas. Describir el \u00e1rbol (por ejemplo "roble, patio de atr\u00e1s, unos 40 pies") ayuda al cliente a confirmar el trabajo sin llamarte.',
    details: [
      'Si se necesit\u00f3 equipo como cami\u00f3n canasta o gr\u00faa, ponlo en su propia l\u00ednea solo si era parte del precio acordado. Anota si fue trabajo de emergencia por tormenta y cualquier permiso que pidi\u00f3 la ciudad.',
      'Incluye el nombre y el contacto de tu negocio, el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el subtotal, el impuesto que aplique y el total. Menciona tu seguro o certificaci\u00f3n solo si es verdad y est\u00e1 vigente.',
    ],
    lineItems: [
      {
        label:
          'Remoción de pino seco, jardín del frente (unos 45 pies, cerca de la casa, en secciones)',
        example: '1 árbol × $950.00 = $950.00',
      },
      {
        label: 'Molienda del tocón del pino 6 pulgadas bajo el suelo, astillas en el hoyo',
        example: '1 tocón × $175.00 = $175.00',
      },
      {
        label:
          'Poda de roble sobre el techo: despejar ramas a 10 pies del techo, quitar ramas secas',
        example: '1 árbol × $425.00 = $425.00',
      },
      {
        label: 'Retiro de troncos y ramas, rastrillado y limpieza',
        example: '1 carga × $150.00 = $150.00',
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
      {
        question: '¿Cómo cobro la molienda de tocones?',
        answer:
          'Pon cada tocón en su propia línea con la profundidad y qué pasó con las astillas, por ejemplo "Molienda de tocón 6 pulgadas bajo el suelo, astillas en el hoyo". Si el cliente quiere que te lleves las astillas o que rellenes con tierra, es otra línea.',
      },
      {
        question: '¿Cómo cobro un trabajo de emergencia o de tormenta?',
        answer:
          'Anota la fecha, que fue trabajo de emergencia o fuera de horario, y lo que hiciste (por ejemplo "retiro de rama de roble caída sobre el techo"). Si tu tarifa de emergencia es más alta, el cliente debió aceptarla antes de empezar; escríbelo en las notas.',
      },
      {
        question: '¿Pongo permisos o grúa en la factura?',
        answer:
          'Sí, cuando fueron parte del precio acordado. Un permiso de la ciudad, una grúa o un camión canasta van cada uno en su propia línea, para que el cliente vea que el costo no fue solo mano de obra.',
      },
      {
        question: '¿La plantilla de factura de servicio de árboles es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de servicio de árboles que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['jardineria', 'cuidado-de-cesped'],
    whatToInclude: {
      heading: 'Qué poner en una factura de servicio de árboles',
      items: [
        {
          label: 'Tu negocio y el cliente',
          body: 'Nombre del negocio, teléfono o correo, el nombre del cliente y la dirección de la propiedad. Agrega tu licencia o certificación de arborista solo si está vigente y tu estado o el trabajo lo piden.',
        },
        {
          label: 'Número de factura, fechas y cotización',
          body: 'Un número de factura, la fecha del trabajo, la fecha de vencimiento y la cotización que sigue si mandaste una.',
        },
        {
          label: 'Cada árbol, descrito',
          body: 'Especie, lugar y altura aproximada, como "pino seco, jardín del frente, unos 45 pies", y lo que hiciste: remoción, aclareo de copa, ramas secas, despeje del techo.',
        },
        {
          label: 'Tocones, limpieza y retiro',
          body: 'La molienda de cada tocón con la profundidad, y el retiro de troncos, ramas y astillas en sus propias líneas, para que el cliente vea lo que incluiste.',
        },
        {
          label: 'Equipo, permisos y tormentas',
          body: 'Una grúa, camión canasta o permiso de la ciudad en su propia línea cuando fue parte del precio, y la fecha y tarifa de cualquier trabajo de emergencia.',
        },
        {
          label: 'Depósito, saldo y cómo pagarte',
          body: 'Cualquier depósito ya pagado, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: remoción, poda y tocón por $1,700',
      intro:
        'Trabajo de ejemplo: un servicio de árboles quita en secciones un pino seco cerca de la casa, muele su tocón, poda un roble que estaba sobre el techo y se lleva todo. El dueño pagó un depósito de $400 para apartar la fecha.',
      lines: [
        {
          description:
            'Remoción de pino seco, jardín del frente (unos 45 pies, cerca de la casa, en secciones)',
          quantity: '1 árbol',
          rate: '$950.00',
          amount: '$950.00',
        },
        {
          description: 'Molienda del tocón del pino 6 pulgadas bajo el suelo, astillas en el hoyo',
          quantity: '1 tocón',
          rate: '$175.00',
          amount: '$175.00',
        },
        {
          description:
            'Poda de roble sobre el techo: despejar ramas a 10 pies del techo, quitar ramas secas',
          quantity: '1 árbol',
          rate: '$425.00',
          amount: '$425.00',
        },
        {
          description: 'Retiro de troncos y ramas, rastrillado y limpieza',
          quantity: '1 carga',
          rate: '$150.00',
          amount: '$150.00',
        },
      ],
      total: '$1,700.00',
      notes:
        'Total del trabajo: $1,700.00. Depósito recibido para apartar la fecha: $400.00. Saldo pendiente: $1,300.00 antes de la fecha de vencimiento. Astillas del tocón dejadas en el hoyo, como acordamos. Paga por Zelle o Venmo (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa los árboles, el trabajo y los precios que acordaste con tu cliente.',
        'En la factura gratis, cobra una línea por el saldo (por ejemplo "Remoción de pino, poda de roble y tocón, saldo después de $400 de depósito", $1,300) y deja la lista y la cuenta completa en las notas, porque las líneas gratis no pueden ser negativas.',
        'Describir cada árbol por especie, lugar y altura deja que el cliente compare la factura con su jardín sin llamarte.',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito para trabajos de árboles',
      paragraphs: [
        'Las podas pequeñas normalmente se pagan al terminar. Un depósito tiene sentido en remociones grandes, trabajos con grúa o de varios días, cuando apartas un equipo, rentas maquinaria o sacas un permiso antes del primer corte: aparta la fecha y cubre esos costos.',
        'Escribe el monto del depósito, lo que cubre y qué pasa si el clima cambia la fecha cuando el cliente aprueba la cotización. En limpiezas de tormenta, acuerda el precio o la tarifa antes de empezar, aunque sea por mensaje.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace; cuando confirmas el depósito, pasa a la factura y el saldo ya aparece calculado.',
      ],
    },
    changeOrderTips: {
      heading: 'Trabajo extra: otro árbol, más limpieza, retiro de astillas',
      paragraphs: [
        'Los trabajos de árboles crecen cuando el equipo ya está ahí: el cliente pide quitar un segundo árbol, quiere que te lleves las astillas en vez de dejarlas, o encuentras una rama colgando sobre la cerca del vecino. Antes de hacer el trabajo extra, dile al cliente qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Extra aprobado (19 nov): quitar maple seco pequeño, costado de la casa", en vez de subir el precio de las líneas originales.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
  },
  pisos: {
    slug: 'pisos',
    enSlug: 'flooring',
    trade: 'Instalación de pisos',
    title: 'Plantilla de factura de pisos gratis | PaidQuick',
    h1: 'Plantilla de factura de pisos gratis',
    lead: 'Cobra el retiro, la preparación del subsuelo, el material, la mano de obra y los remates por pie cuadrado en líneas separadas, muestra el depósito ya pagado y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de pisos gratis: qué incluir, un ejemplo de $5,000 de instalación de LVP por pie cuadrado con desperdicio, depósito de $1,500 y un cambio aprobado de subsuelo, consejos de depósito y órdenes de cambio, y la herramienta gratis.',
    intro:
      'Una factura de pisos es más clara cuando se basa en los pies cuadrados. Nombra los cuartos y el tipo de piso, y pon por separado el retiro del piso viejo, la preparación del subsuelo, el material, la mano de obra por pie cuadrado y los remates o transiciones. El cliente puede revisar la cuenta cuando ve el área y el precio.',
    details: [
      'Di quién compró el piso. Si el cliente compró el material, cobra solo tu mano de obra y suministros; si tú lo compraste, anota el producto, los pies cuadrados que pediste (con el desperdicio incluido) y el precio. Anota mover muebles o la disposición del piso viejo solo si estaba en la cotización.',
      'Incluye el número de factura, las fechas de emisión y vencimiento, el subtotal, el impuesto que aplique, el depósito recibido y el saldo pendiente. Usa los mismos pies cuadrados de la cotización o explica la diferencia.',
    ],
    lineItems: [
      {
        label: 'Retiro y desecho de alfombra y acolchado viejos',
        example: '600 pies² × $1.00 = $600.00',
      },
      {
        label: 'Preparación del subsuelo: limpiar, parchar y nivelar partes bajas',
        example: '1 trabajo × $300.00 = $300.00',
      },
      {
        label: 'Piso LVP, material del contratista (600 pies² + 10% de desperdicio)',
        example: '660 pies² × $3.00 = $1,980.00',
      },
      {
        label: 'Instalación de piso flotante LVP con base (underlayment)',
        example: '600 pies² × $2.50 = $1,500.00',
      },
      {
        label: 'Moldura de cuarto de caña (quarter round), instalada',
        example: '200 pies × $2.00 = $400.00',
      },
      {
        label: 'Cambio aprobado: reemplazo de subsuelo dañado por agua (plywood de 3/4 pulgada)',
        example: '2 hojas × $110.00 = $220.00',
      },
    ],
    terms: `Usa las condiciones de depósito y pago final de tu cotización, y muestra el depósito ya recibido. Indica cuándo vence el saldo. ${OWN_METHODS} Los montos de ejemplo no son una cotización.`,
    faq: [
      {
        question: '¿La factura de pisos debe mostrar los pies cuadrados?',
        answer:
          'Sí. Mostrar los pies cuadrados y el precio por pie cuadrado le permite al cliente revisar el total rápido. Usa los mismos pies cuadrados de la cotización o explica la diferencia en las notas.',
      },
      {
        question: '¿Cómo muestro el desperdicio en la factura de pisos?',
        answer:
          'Cobra la mano de obra por el área medida y el material por la cantidad que pediste, y dilo en la descripción, por ejemplo "Piso LVP (600 pies² + 10% de desperdicio)", 660 pies². Así el cliente entiende por qué el material tiene más pies cuadrados que sus cuartos.',
      },
      {
        question: '¿Y si el cliente compró el piso?',
        answer:
          'Anota que el cliente puso el material y cobra solo tu mano de obra, la preparación, los remates y los suministros que pusiste tú, como la base o el pegamento.',
      },
      {
        question: '¿Cómo cobro el subsuelo dañado que encontré al quitar el piso viejo?',
        answer:
          'Enséñale el daño al cliente (las fotos ayudan), acuerden el precio antes de arreglarlo y consigue un sí por escrito, aunque sea un mensaje de texto. Luego cóbralo en su propia línea, por ejemplo "Cambio aprobado: reemplazo de subsuelo dañado por agua, 2 hojas × $110", en vez de subir el precio de la instalación.',
      },
      {
        question: '¿Debo cobrar por mover muebles o electrodomésticos?',
        answer:
          'Solo si estaba en tu cotización o el cliente lo aceptó antes del trabajo. Si lo cobras, ponlo en su propia línea para que no quede escondido en el precio de instalación.',
      },
      {
        question: '¿La plantilla de factura de pisos es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de pisos que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['pintura', 'contratista-general', 'handyman'],
    whatToInclude: {
      heading: 'Qué poner en una factura de pisos',
      items: [
        {
          label: 'Tu negocio y el cliente',
          body: 'Nombre del negocio, teléfono o correo, tu número de licencia donde tu estado lo pida, el nombre del cliente y la dirección del trabajo.',
        },
        {
          label: 'Número de factura, fechas y cotización',
          body: 'Un número de factura, la fecha de la instalación, la fecha de vencimiento y la cotización que sigue.',
        },
        {
          label: 'Cuartos, tipo de piso y pies cuadrados',
          body: 'Qué cuartos hiciste, el producto (LVP, laminado, madera, cerámica) y los pies cuadrados medidos, para que el cliente lo compare con la cotización.',
        },
        {
          label: 'Retiro, preparación e instalación por separado',
          body: 'El retiro y desecho, la preparación o nivelación del subsuelo y la mano de obra por pie cuadrado, cada uno en su propia línea y no en un solo total.',
        },
        {
          label: 'Material, desperdicio y remates',
          body: 'Quién compró el piso, los pies cuadrados pedidos con el desperdicio incluido, y las molduras, zócalos y transiciones.',
        },
        {
          label: 'Depósito, saldo y cómo pagarte',
          body: 'El depósito ya recibido, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: instalación de LVP de $5,000 con un cambio de subsuelo',
      intro:
        'Trabajo de ejemplo: un instalador cambia la alfombra por piso de vinil de lujo (LVP) en la sala, el pasillo y dos cuartos, 600 pies² medidos. El instalador pone el material y pide 10% extra para cortes y desperdicio. Al quitar la alfombra aparecen dos hojas de subsuelo dañadas por agua cerca del baño; el cliente aprueba la reparación por mensaje antes de hacerla. El cliente pagó un depósito de $1,500 para poder pedir el material.',
      lines: [
        {
          description: 'Retiro y desecho de alfombra y acolchado viejos',
          quantity: '600 pies²',
          rate: '$1.00',
          amount: '$600.00',
        },
        {
          description: 'Preparación del subsuelo: limpiar, parchar y nivelar partes bajas',
          quantity: '1 trabajo',
          rate: '$300.00',
          amount: '$300.00',
        },
        {
          description: 'Piso LVP, material del contratista (600 pies² + 10% de desperdicio)',
          quantity: '660 pies²',
          rate: '$3.00',
          amount: '$1,980.00',
        },
        {
          description: 'Instalación de piso flotante LVP con base (underlayment)',
          quantity: '600 pies²',
          rate: '$2.50',
          amount: '$1,500.00',
        },
        {
          description: 'Moldura de cuarto de caña (quarter round), instalada',
          quantity: '200 pies',
          rate: '$2.00',
          amount: '$400.00',
        },
        {
          description:
            'Cambio aprobado: reemplazo de subsuelo dañado por agua (plywood de 3/4 pulgada)',
          quantity: '2 hojas',
          rate: '$110.00',
          amount: '$220.00',
        },
      ],
      total: '$5,000.00',
      notes:
        'Total del trabajo: $5,000.00. Depósito recibido para materiales: $1,500.00. Saldo pendiente: $3,500.00 antes de la fecha de vencimiento. Reparación del subsuelo aprobada por mensaje antes del trabajo. Las tablas sobrantes se quedan con el cliente para reparaciones futuras. Paga por Zelle o Venmo (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa los pies cuadrados, el producto y los precios que acordaste con tu cliente.',
        'En la factura gratis, cobra una línea por el saldo (por ejemplo "Instalación de LVP según cotización, saldo después de $1,500 de depósito", $3,500) y deja la lista y la cuenta completa en las notas, porque las líneas gratis no pueden ser negativas.',
        'Mostrar el área medida para la mano de obra y el área pedida (con desperdicio) para el material contesta la pregunta que más hacen los clientes: "¿por qué el material tiene más pies cuadrados que mis cuartos?"',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito para trabajos de pisos',
      paragraphs: [
        'Cuando tú pones el piso, normalmente lo pagas antes del día de instalación, así que muchos instaladores piden al firmar un depósito que cubre el material y el saldo al terminar. Cuando el cliente compra el piso, es común pedir un depósito más chico o ninguno. Algunos estados limitan cuánto puede cobrar un contratista por adelantado; revisa las reglas de tu estado.',
        'Escribe el monto del depósito, lo que cubre y cuándo vence el saldo en la cotización que aprueba el cliente, y repítelo en la factura para que la cuenta sea fácil de seguir.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace; cuando confirmas el depósito, pasa a la factura y el saldo ya aparece calculado.',
      ],
    },
    changeOrderTips: {
      heading: 'Órdenes de cambio: subsuelo dañado, más nivelación, cuartos extra',
      paragraphs: [
        'Muchas veces no ves el subsuelo hasta que sale el piso viejo: partes blandas o dañadas por agua, zonas bajas que necesitan más nivelador o una segunda capa de piso viejo. Pon en tu cotización un precio por hoja o por bolsa para los casos más probables y, antes de hacer el trabajo extra, dile al cliente qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Cambio aprobado (2 dic): reemplazo de subsuelo dañado por agua, 2 hojas", en vez de subir el precio de las líneas originales. Haz lo mismo si el cliente agrega un clóset u otro cuarto.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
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
    h1: 'Plantilla de factura de control de plagas gratis',
    lead: 'Cobra tratamientos, inspecciones y planes recurrentes en una sola factura clara, pon la próxima visita y cómo te paga el cliente, y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de control de plagas gratis: qué incluir (áreas tratadas, productos, garantía, próxima visita), un ejemplo de primera visita de $310 y consejos para planes. Sin registro.',
    intro:
      'Una factura de control de plagas debe decir qu\u00e9 se trat\u00f3 y cu\u00e1ndo. Anota la direcci\u00f3n, la fecha del tratamiento y el tipo de servicio, como tratamiento trimestral general, inspecci\u00f3n de termitas o exclusi\u00f3n de roedores. En planes recurrentes, indica el periodo de servicio que cubre la factura.',
    details: [
      'Separa el tratamiento inicial de las visitas de seguimiento y los extras de una sola vez. Si anotas las zonas tratadas, hazlo simple y exacto, por ejemplo "z\u00f3calos interiores, per\u00edmetro exterior, garaje".',
      'Incluye el nombre de tu negocio, el n\u00famero de licencia si tu estado lo exige, el n\u00famero de factura, las fechas de emisi\u00f3n y vencimiento, el subtotal, el impuesto que aplique y el total.',
    ],
    lineItems: [
      {
        label: 'Tratamiento inicial general, interior y perímetro exterior (hormigas, cucarachas)',
        example: '1 servicio × $175.00 = $175.00',
      },
      {
        label: 'Cebo en gel en cocina y baños (grietas y rendijas)',
        example: '1 tratamiento × $60.00 = $60.00',
      },
      { label: 'Trampas para roedores en el garaje', example: '4 trampas × $12.50 = $50.00' },
      { label: 'Retiro de nido de avispas, alero del frente', example: '1 nido × $25.00 = $25.00' },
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
      {
        question: '¿Pongo en la factura los productos que apliqué?',
        answer:
          'Muchos negocios de control de plagas anotan los productos usados (y su número de registro) en el reporte de servicio o en la factura, y algunos estados lo exigen en el registro del servicio. Revisa las reglas de tu estado; si das un reporte aparte, anota en la factura que se entregó.',
      },
      {
        question: '¿Cómo muestro una garantía de re-tratamiento?',
        answer:
          'Escríbela en las notas tal como dice tu acuerdo de servicio, por ejemplo "Re-tratamiento sin costo si regresan las hormigas en los 30 días siguientes". No prometas en la factura más de lo que cubre el acuerdo.',
      },
      {
        question: '¿Agrego la fecha del próximo servicio?',
        answer:
          'Sí, en los planes. Una línea en las notas como "Próxima visita trimestral: semana del 22 de febrero" le dice al cliente qué está pagando y reduce las llamadas para agendar.',
      },
      {
        question: '¿La plantilla de factura de control de plagas es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de control de plagas que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['cuidado-de-cesped', 'limpieza'],
    whatToInclude: {
      heading: 'Qué poner en una factura de control de plagas',
      items: [
        {
          label: 'Tu negocio, licencia y el cliente',
          body: 'Nombre del negocio, teléfono o correo, el número de licencia o de aplicador que pide tu estado, el nombre del cliente y la dirección del servicio.',
        },
        {
          label: 'Número de factura, fechas y plan',
          body: 'Un número de factura, la fecha del servicio, la fecha de vencimiento y, en los planes, el nombre del plan y el periodo que cubre la factura.',
        },
        {
          label: 'Plaga y áreas tratadas',
          body: 'Contra qué trataste (hormigas, cucarachas, roedores, termitas) y dónde: zócalos, cocina, garaje, perímetro exterior.',
        },
        {
          label: 'Tratamientos y extras en su propia línea',
          body: 'El tratamiento principal, el cebo o las trampas, el retiro de nidos y otros extras, cada uno en su línea, para que el cliente vea por qué el total es más alto que el precio base.',
        },
        {
          label: 'Productos, garantía y próxima visita',
          body: 'Los productos usados si tu estado o tu práctica lo piden, el periodo de re-tratamiento de tu acuerdo y la próxima visita programada.',
        },
        {
          label: 'Pago y cómo pagarte',
          body: 'El total o saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: una primera visita de $310',
      intro:
        'Trabajo de ejemplo: un negocio de control de plagas hace la primera visita en una casa de 1,800 pies² con hormigas y cucarachas: un tratamiento general del interior y del perímetro, cebo en gel en la cocina y los baños, trampas en el garaje y el retiro de un nido de avispas del alero del frente.',
      lines: [
        {
          description:
            'Tratamiento inicial general, interior y perímetro exterior (hormigas, cucarachas)',
          quantity: '1',
          rate: '$175.00',
          amount: '$175.00',
        },
        {
          description: 'Cebo en gel en cocina y baños (grietas y rendijas)',
          quantity: '1',
          rate: '$60.00',
          amount: '$60.00',
        },
        {
          description: 'Trampas para roedores en el garaje',
          quantity: '4 trampas',
          rate: '$12.50',
          amount: '$50.00',
        },
        {
          description: 'Retiro de nido de avispas, alero del frente',
          quantity: '1',
          rate: '$25.00',
          amount: '$25.00',
        },
      ],
      total: '$310.00',
      notes:
        'Servicio del 20 de noviembre. Los productos aplicados están en el reporte de servicio que se dejó al cliente. Re-tratamiento sin costo si regresan las hormigas o cucarachas en los 30 días siguientes, según el acuerdo de servicio. Próxima visita trimestral: semana del 22 de febrero. Total a pagar: $310.00 al recibir. Paga por Zelle o Cash App (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa los tratamientos y precios que acordaste con tu cliente.',
        'Poner el periodo de re-tratamiento y la próxima visita en las notas contesta las dos preguntas por las que más llaman los clientes.',
        'Las reglas sobre lo que debe mostrar un registro de servicio cambian por estado; revisa las tuyas y mantén la factura igual a tu reporte de servicio.',
      ],
    },
    depositTips: {
      heading: 'Consejos de pago para planes de control de plagas',
      paragraphs: [
        'El servicio general normalmente se paga en cada visita o por periodo, así que los depósitos son raros. Tienen sentido en trabajos grandes de una sola vez, como tratamiento de termitas, exclusión de roedores o fauna, cuando compras materiales y apartas varias horas.',
        'En los planes, escribe el precio del plan, cada cuánto visitas y cuándo vence cada factura cuando el cliente se inscribe, y repite el mismo formato en cada factura.',
        'Con PaidQuick Pro, las facturas recurrentes pueden salir con un calendario, y una cotización para un trabajo grande puede pedir un depósito que el cliente aprueba desde un enlace.',
      ],
    },
    changeOrderTips: {
      heading: 'Trabajo extra: plagas nuevas, áreas agregadas, visitas extra',
      paragraphs: [
        'Las visitas cambian en la puerta: el cliente menciona ratones en el ático, quiere que también trates el cobertizo o pide una visita extra antes de la trimestral. Antes de hacer el trabajo extra, dile al cliente qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Extra aprobado (20 nov): inspección del ático y 2 estaciones de cebo", en vez de subir el precio de la línea del plan.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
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
    trade: 'Instalación de cercas',
    title: 'Plantilla de factura de cercas gratis | PaidQuick',
    h1: 'Plantilla de factura de cercas gratis',
    lead: 'Cobra instalaciones y reparaciones de cercas por pie lineal, pon los portones y el retiro de la cerca vieja en sus propias líneas, muestra el depósito ya pagado y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de cercas gratis: qué incluir, un ejemplo de $5,220 de cerca de privacidad de madera por pie lineal con retiro de la cerca vieja, un portón agregado a mitad del trabajo y depósito de $1,500, consejos de depósito y órdenes de cambio, y la herramienta gratis.',
    intro:
      'Una factura de cercas es más fácil de revisar cuando usa pies lineales. Nombra la propiedad y el tipo de cerca, y pon por separado la instalación por pie, los portones, el retiro de la cerca vieja y cualquier extra. Anota la altura y el material, por ejemplo "madera de privacidad de 6 pies" o "aluminio de 4 pies".',
    details: [
      'Di quién puso los materiales y cómo se pusieron los postes (por ejemplo, en concreto). Si el trabajo incluyó un permiso o la aprobación de la asociación (HOA), pon el costo del permiso aparte. Para reparaciones, describe la sección reparada y cuántos postes o paneles cambiaste.',
      'Incluye el número de factura, las fechas de emisión y vencimiento, el depósito recibido, el subtotal, el impuesto que aplique y el saldo pendiente. Usa los mismos pies lineales de la cotización o explica la diferencia.',
    ],
    lineItems: [
      {
        label: 'Retiro y desecho de cerca vieja de malla (chain-link)',
        example: '120 pies lineales × $5.00 = $600.00',
      },
      {
        label: 'Cerca de privacidad de madera de 6 pies, instalada (postes en concreto)',
        example: '120 pies lineales × $35.00 = $4,200.00',
      },
      {
        label: 'Cambio aprobado: portón peatonal de 4 pies con bisagras y pestillo',
        example: '1 portón × $420.00 = $420.00',
      },
    ],
    terms: `Los trabajos de cercas muchas veces piden un depósito antes de pedir los materiales. Muestra el depósito ya recibido y el saldo que vence al terminar. ${OWN_METHODS} Los montos de ejemplo no son una cotización.`,
    faq: [
      {
        question: '¿La factura de cercas debe mostrar pies lineales?',
        answer:
          'Sí. Los pies lineales por la tarifa es como se calcula la mayoría de las cercas, así que mostrar ambos le permite al cliente revisar el total. Usa los mismos pies de la cotización o explica la diferencia en las notas.',
      },
      {
        question: '¿Los portones van en líneas separadas?',
        answer:
          'Sí. Un portón lleva sus propios herrajes y normalmente cuesta más que una sección de cerca del mismo ancho, así que pon cada portón (peatonal o doble para carro) en su propia línea para que el total sea fácil de entender.',
      },
      {
        question: '¿Debo separar materiales y mano de obra?',
        answer:
          'Las dos formas funcionan si coinciden con tu cotización. Un precio instalado por pie lineal es lo más fácil de leer; separar material y mano de obra ayuda cuando el cliente puso parte de los materiales o pregunta cuánto cuesta la madera.',
      },
      {
        question: '¿Cómo cobro un portón o trabajo extra que el cliente pide a mitad del trabajo?',
        answer:
          'Dile al cliente qué es y cuánto cuesta antes de hacerlo, y consigue un sí por escrito, aunque sea un mensaje de texto. Luego cóbralo en su propia línea, por ejemplo "Cambio aprobado: portón peatonal de 4 pies, 1 × $420", en vez de subir el precio por pie.',
      },
      {
        question: '¿Cómo hago la factura de una reparación de cerca?',
        answer:
          'Describe la sección que reparaste y pon lo que cambiaste con cantidad y precio en cada línea, por ejemplo cuántos postes enderezaste o cambiaste, los paneles o tablas, y el retiro de escombros. Agrega un cargo por visita o mínimo solo si estaba en tu cotización.',
      },
      {
        question: '¿La plantilla de factura de cercas es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de cercas que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['jardineria', 'contratista-general', 'handyman'],
    whatToInclude: {
      heading: 'Qué poner en una factura de cercas',
      items: [
        {
          label: 'Tu negocio y el cliente',
          body: 'Nombre del negocio, teléfono o correo, tu número de licencia donde tu estado lo pida, el nombre del cliente y la dirección del trabajo.',
        },
        {
          label: 'Número de factura, fechas y cotización',
          body: 'Un número de factura, la fecha en que terminaste la cerca, la fecha de vencimiento y la cotización que sigue.',
        },
        {
          label: 'Tipo de cerca, altura y largo',
          body: 'El material y el estilo (madera de privacidad, aluminio, vinil, malla), la altura y los pies lineales instalados, para que el cliente lo compare con la cotización.',
        },
        {
          label: 'Portones, retiro y extras por separado',
          body: 'Cada portón, el retiro y desecho de la cerca vieja y los extras como postes adicionales, cada uno en su propia línea y no en un solo total.',
        },
        {
          label: 'Permiso, HOA y línea de la cerca',
          body: 'El costo del permiso si tú lo sacaste, y una nota breve de la aprobación de la HOA y de dónde confirmó el cliente que va la cerca.',
        },
        {
          label: 'Depósito, saldo y cómo pagarte',
          body: 'El depósito ya recibido, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: cerca de privacidad de $5,220 con un portón agregado',
      intro:
        'Trabajo de ejemplo: un instalador cambia 120 pies lineales de cerca vieja de malla por una cerca de privacidad de madera de 6 pies, con los postes en concreto. El cliente pagó un depósito de $1,500 para poder pedir los materiales. A mitad del trabajo, el cliente pregunta: "Ya que estás aquí, ¿me pones una puerta?" El instalador le cotiza $420 por un portón peatonal de 4 pies y consigue un sí por mensaje antes de hacerlo.',
      lines: [
        {
          description: 'Retiro y desecho de cerca vieja de malla (chain-link)',
          quantity: '120 pies lineales',
          rate: '$5.00',
          amount: '$600.00',
        },
        {
          description: 'Cerca de privacidad de madera de 6 pies, instalada (postes en concreto)',
          quantity: '120 pies lineales',
          rate: '$35.00',
          amount: '$4,200.00',
        },
        {
          description: 'Cambio aprobado: portón peatonal de 4 pies con bisagras y pestillo',
          quantity: '1 portón',
          rate: '$420.00',
          amount: '$420.00',
        },
      ],
      total: '$5,220.00',
      notes:
        'Total del trabajo: $5,220.00. Depósito recibido para materiales: $1,500.00. Saldo pendiente: $3,720.00 antes de la fecha de vencimiento. Portón agregado a pedido del cliente, aprobado por mensaje antes del trabajo. Paga por Zelle o Venmo (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa los pies, los materiales y los precios que acordaste con tu cliente.',
        'En la factura gratis, cobra una línea por el saldo (por ejemplo "Cerca de privacidad según cotización, saldo después de $1,500 de depósito", $3,720) y deja la lista y la cuenta completa en las notas, porque las líneas gratis no pueden ser negativas.',
        'Poner el portón agregado en su propia línea de "Cambio aprobado", en vez de subir el precio por pie, le muestra al cliente exactamente qué cambió y cuándo lo aprobó.',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito para trabajos de cercas',
      paragraphs: [
        'Los postes, rieles, tablas, el concreto y los herrajes de los portones normalmente se compran antes del día de instalación, así que muchos instaladores piden al firmar un depósito que cubre los materiales y el saldo al terminar la cerca. Algunos estados limitan cuánto puede cobrar un contratista por adelantado; revisa las reglas de tu estado.',
        'Escribe el monto del depósito, lo que cubre y cuándo vence el saldo en la cotización que aprueba el cliente, y repítelo en la factura para que la cuenta sea fácil de seguir.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace; cuando confirmas el depósito, pasa a la factura y el saldo ya aparece calculado.',
      ],
    },
    changeOrderTips: {
      heading: 'Órdenes de cambio: portones extra, más pies, piedra en los hoyos',
      paragraphs: [
        'Los trabajos de cercas cambian en el sitio: el cliente quiere agregar un portón, la cerca tiene que llegar más lejos hasta la casa, o el equipo encuentra piedra o raíces donde va un poste. Pon en tu cotización un precio para los extras más probables (por portón, por pie lineal extra, por hoyo difícil de cavar) y, antes de hacer el trabajo extra, dile al cliente qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Cambio aprobado (4 dic): portón peatonal de 4 pies con bisagras y pestillo", en vez de subir el precio de las líneas originales.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
  },
  drywall: {
    slug: 'drywall',
    enSlug: 'drywall',
    trade: 'Drywall',
    title: 'Plantilla de factura de drywall gratis | PaidQuick',
    h1: 'Plantilla de factura de drywall gratis',
    lead: 'Cobra la instalación y el acabado de drywall (sheetrock) por pie cuadrado, pon la textura, los parches y el retiro de escombros en sus propias líneas, muestra el depósito ya pagado y descarga el PDF gratis. Sin registro.',
    description:
      'Plantilla de factura de drywall gratis: qué incluir, un ejemplo de $3,202 de un garaje con drywall instalado y terminado por pie cuadrado, acabado nivel 4, textura en el techo, un parche aprobado y depósito de $900, consejos de depósito y órdenes de cambio, y la herramienta gratis.',
    intro:
      'Una factura de drywall debe mostrar el área y el nivel de acabado. Nombra los cuartos, y pon por separado la instalación, la cinta y el acabado, la textura y los parches. En trabajo nuevo, los pies cuadrados o las láminas hacen fácil revisar el total; en reparaciones, describe cada parche y su tamaño.',
    details: [
      'Di si el primer o la pintura están incluidos o los hará otro oficio. Si quitaste drywall dañado, pon la demolición y el retiro aparte cuando estaban en la cotización.',
      'Incluye el número de factura, las fechas de emisión y vencimiento, el depósito recibido, el subtotal, el impuesto que aplique y el saldo pendiente. Usa los mismos pies cuadrados de la cotización o explica la diferencia.',
    ],
    lineItems: [
      {
        label: 'Instalar drywall de 5/8, paredes y techo del garaje (material y mano de obra)',
        example: '960 pies² × $1.60 = $1,536.00',
      },
      {
        label: 'Cinta, masilla y acabado nivel 4 (liso, listo para pintar)',
        example: '960 pies² × $1.10 = $1,056.00',
      },
      { label: 'Textura knockdown en el techo', example: '440 pies² × $0.75 = $330.00' },
      {
        label: 'Cambio aprobado: cortar y parchar sección de pared dañada por agua',
        example: '1 parche × $185.00 = $185.00',
      },
      { label: 'Limpieza y retiro de desperdicio', example: '1 carga × $95.00 = $95.00' },
    ],
    terms: `Los trabajos de drywall muchas veces piden un depósito antes de que llegue el material. Muestra el depósito ya recibido y el saldo que vence al terminar. ${OWN_METHODS} Los montos de ejemplo no son una cotización.`,
    faq: [
      {
        question: '¿Cobro el drywall por pie cuadrado o por lámina?',
        answer:
          'Las dos formas funcionan si coinciden con tu cotización. Los pies cuadrados de drywall instalado son comunes en trabajo nuevo porque el cliente los puede comparar con el tamaño de los cuartos; por lámina también sirve, si dices el tamaño (por ejemplo 4 x 12 pies). Usa la misma unidad en la cotización y en la factura.',
      },
      {
        question: '¿La instalación y el acabado van en líneas separadas?',
        answer:
          'Sí, cuando los cobras por separado. Colgar, encintar y dar acabado, y la textura son pasos distintos, muchas veces en días distintos, así que líneas separadas muestran cuánto cuesta cada uno y facilitan una factura parcial si cobras por etapas.',
      },
      {
        question: '¿Debo poner el nivel de acabado en la factura?',
        answer:
          'Sí. Escribir "nivel 4, liso, listo para pintar" o "nivel 5, capa completa de masilla" en la línea de acabado le dice al cliente exactamente qué pagó y evita preguntas cuando llega el pintor. Usa el mismo nivel de la cotización.',
      },
      {
        question: '¿Cómo facturo reparaciones de drywall?',
        answer:
          'Anota cada reparación con su ubicación y tamaño aproximado, por ejemplo "parche en el techo del pasillo, unos 2 x 2 pies", y su precio. Si también igualaste la textura o pusiste primer, dilo en la línea. Agrega un cargo por visita o mínimo solo si estaba en tu cotización.',
      },
      {
        question: '¿La pintura va en la factura de drywall?',
        answer:
          'Solo si tú pintaste. Si no, agrega una nota que diga que las paredes quedaron listas para pintar, para que el cliente sepa que la pintura es otro trabajo.',
      },
      {
        question: '¿La plantilla de factura de drywall es gratis?',
        answer:
          'Sí. El creador de facturas es gratis, no pide registro y descarga un PDF. Ábrelo desde esta página y empieza con líneas de ejemplo de drywall que puedes editar o borrar. PaidQuick no cobra comisiones; tu app de pago puede tener las suyas.',
      },
    ],
    relatedTrades: ['pintura', 'contratista-general', 'handyman'],
    whatToInclude: {
      heading: 'Qué poner en una factura de drywall',
      items: [
        {
          label: 'Tu negocio y el cliente',
          body: 'Nombre del negocio, teléfono o correo, tu número de licencia donde tu estado lo pida, el nombre del cliente y la dirección del trabajo.',
        },
        {
          label: 'Número de factura, fechas y cotización',
          body: 'Un número de factura, la fecha en que terminaste el trabajo, la fecha de vencimiento y la cotización que sigue.',
        },
        {
          label: 'Cuartos, tipo de drywall y pies cuadrados',
          body: 'En qué cuartos o áreas trabajaste, el tipo y grosor de la lámina (por ejemplo 1/2, 5/8 o resistente a la humedad) y los pies cuadrados o láminas instaladas.',
        },
        {
          label: 'Nivel de acabado y textura',
          body: 'El nivel de acabado (por ejemplo nivel 4, listo para pintar) y la textura, como knockdown o cáscara de naranja, cada uno en su propia línea.',
        },
        {
          label: 'Parches, demolición y retiro por separado',
          body: 'Cada reparación con su ubicación y tamaño, el retiro del drywall dañado y la limpieza o retiro de escombros, cada uno en su línea y no en un solo total.',
        },
        {
          label: 'Depósito, saldo y cómo pagarte',
          body: 'El depósito ya recibido, el saldo pendiente y los métodos de pago que aceptas (Venmo, Cash App, Zelle, PayPal).',
        },
      ],
    },
    workedExample: {
      heading: 'Ejemplo: garaje de $3,202 con drywall terminado y un parche agregado',
      intro:
        'Trabajo de ejemplo: un contratista de drywall instala y termina un garaje para dos carros, 960 pies cuadrados de lámina de 5/8 en paredes y techo, con acabado nivel 4 para que el pintor del cliente pueda empezar de una vez, y textura knockdown en los 440 pies² del techo. El cliente pagó un depósito de $900 para que llegaran las láminas y la masilla. Al colgar, el equipo encuentra una sección de pared manchada y blanda detrás del calentador de agua. El contratista se la enseña al cliente, le cotiza $185 para cortarla y parcharla, y consigue un sí por mensaje antes de hacerlo.',
      lines: [
        {
          description:
            'Instalar drywall de 5/8, paredes y techo del garaje (material y mano de obra)',
          quantity: '960 pies²',
          rate: '$1.60',
          amount: '$1,536.00',
        },
        {
          description: 'Cinta, masilla y acabado nivel 4 (liso, listo para pintar)',
          quantity: '960 pies²',
          rate: '$1.10',
          amount: '$1,056.00',
        },
        {
          description: 'Textura knockdown en el techo',
          quantity: '440 pies²',
          rate: '$0.75',
          amount: '$330.00',
        },
        {
          description: 'Cambio aprobado: cortar y parchar sección de pared dañada por agua',
          quantity: '1 parche',
          rate: '$185.00',
          amount: '$185.00',
        },
        {
          description: 'Limpieza y retiro de desperdicio',
          quantity: '1 carga',
          rate: '$95.00',
          amount: '$95.00',
        },
      ],
      total: '$3,202.00',
      notes:
        'Total del trabajo: $3,202.00. Depósito recibido para materiales: $900.00. Saldo pendiente: $2,302.00 antes de la fecha de vencimiento. Paredes con acabado nivel 4, listas para pintar; la pintura no está incluida. Parche detrás del calentador aprobado por mensaje antes del trabajo. Paga por Zelle o Venmo (datos abajo).',
      takeaways: [
        'Números de ejemplo solo para el formato. Usa los pies cuadrados, el nivel de acabado y los precios que acordaste con tu cliente.',
        'En la factura gratis, cobra una línea por el saldo (por ejemplo "Drywall del garaje según cotización, saldo después de $900 de depósito", $2,302) y deja la lista y la cuenta completa en las notas, porque las líneas gratis no pueden ser negativas.',
        'Poner el parche en su propia línea de "Cambio aprobado", en vez de subir el precio por pie cuadrado, le muestra al cliente exactamente qué cambió y cuándo lo aprobó.',
      ],
    },
    depositTips: {
      heading: 'Consejos de depósito para trabajos de drywall',
      paragraphs: [
        'Las láminas, la masilla, la cinta y las esquineras normalmente se entregan antes de que empiece el equipo, así que muchos contratistas de drywall piden al firmar un depósito que cubre los materiales y el saldo al terminar el acabado. Algunos estados limitan cuánto puede cobrar un contratista por adelantado; revisa las reglas de tu estado.',
        'Escribe el monto del depósito, lo que cubre y cuándo vence el saldo en la cotización que aprueba el cliente, y repítelo en la factura para que la cuenta sea fácil de seguir. En trabajos grandes, un pago después de colgar y el saldo después del acabado mantiene parejas las dos partes.',
        'Con PaidQuick Pro, una cotización puede pedir un depósito que el cliente aprueba desde un enlace; cuando confirmas el depósito, pasa a la factura y el saldo ya aparece calculado.',
      ],
    },
    changeOrderTips: {
      heading: 'Órdenes de cambio: daño escondido, cuartos extra, un acabado más fino',
      paragraphs: [
        'Los trabajos de drywall cambian cuando se abren las paredes: el equipo encuentra láminas dañadas por agua o blandas, el cliente agrega un clóset o un techo, o pide un acabado nivel 5 más liso que el de la cotización. Pon en tu cotización un precio para los extras más probables (por parche, por pie cuadrado extra, por nivel de acabado) y, antes de hacer el trabajo extra, dile al cliente qué es y cuánto cuesta, y consigue un sí por escrito, aunque sea un mensaje de texto.',
        'En la factura, ponlo en su propia línea, por ejemplo "Cambio aprobado (7 dic): cortar y parchar sección de pared dañada por agua", en vez de subir el precio de las líneas originales.',
        'Con PaidQuick Pro puedes enviar una orden de cambio desde la cotización; el cliente la aprueba o la rechaza desde un enlace, y los cambios aprobados pasan a la factura.',
      ],
    },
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
      { label: 'Driveway y banqueta, 760 pies²', example: 'Ejemplo: 760 pies² × $0.25 = $190.00' },
      { label: 'Lavado suave de la casa, un piso', example: 'Ejemplo: 1 casa = $300.00' },
      {
        label: 'Opcional: tratamiento de manchas de aceite y óxido',
        example: 'Ejemplo: 1 tratamiento = $35.00',
      },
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
