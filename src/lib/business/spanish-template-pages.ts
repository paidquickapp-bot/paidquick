// @polsia:user-owned — Spanish versions of the trade invoice and estimate template pages.
//
// Each Spanish page maps to its English twin (`enSlug`) for hreflang alternates. Content is a
// translation of src/lib/business/invoice-template-pages.ts and estimate-template-pages.ts;
// sample amounts are formatting examples only, exactly as on the English pages.
import type { EstimateTemplateSlug } from '@/lib/business/estimate-template-pages';
import type { InvoiceTemplateSlug } from '@/lib/business/invoice-template-pages';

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
  | 'detallado-de-autos';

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
          'Sí. Anota las fechas o visitas que cubre, la frecuencia acordada y los extras aprobados para que el cobro recurrente sea fácil de verificar.',
      },
    ],
  },
  limpieza: {
    slug: 'limpieza',
    enSlug: 'cleaning',
    trade: 'Limpieza',
    title: 'Plantilla de factura de limpieza gratis | PaidQuick',
    description:
      'Haz una factura de limpieza profesional con detalles por cuarto o servicio, precios de muestra, condiciones claras y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de limpieza es más clara cuando relaciona el monto con una propiedad, una fecha de servicio y un alcance de trabajo específicos. Empieza con los datos de tu negocio y del cliente, el número de factura, la fecha de emisión, la dirección del servicio y la fecha o el periodo que cubre. Luego desglosa la limpieza regular, la limpieza profunda, la limpieza de mudanza, los cuartos adicionales, los productos y los extras aprobados. Una descripción corta como “limpieza profunda de cocina” le da al cliente más contexto que una sola línea que diga “limpieza”.',
    details: [
      'Para clientes recurrentes, residenciales o comerciales, muestra cada visita o periodo y anota la frecuencia del servicio. Si el precio cambia por los pies cuadrados, el número de cuartos o el estado de la propiedad, menciona en las notas la base acordada.',
      'Separa la mano de obra de los productos cuando esa diferencia importe. Anota pedidos especiales, como limpiar dentro del horno, ventanas por dentro o cambio de sábanas, solo cuando el cliente los pidió o los aprobó.',
    ],
    lineItems: [
      { label: 'Limpieza regular de casa', example: '1 servicio × $165.00 = $165.00' },
      { label: 'Extra: dentro del horno', example: '1 extra × $35.00 = $35.00' },
      { label: 'Limpieza profunda de mudanza', example: '1 servicio × $325.00 = $325.00' },
      { label: 'Productos de limpieza', example: '1 paquete × $18.00 = $18.00' },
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
    ],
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
      'Haz una factura de jardinería con las áreas del servicio, rangos de precio de ejemplo en Florida, condiciones de pago claras y la herramienta gratis de PaidQuick.',
    intro:
      'Una factura de jardinería debe mostrar qué áreas atendiste y si fue mantenimiento recurrente o un proyecto de una sola vez. Incluye la dirección de la propiedad, la fecha del servicio y el periodo que cobras, y separa el cuidado de rutina de la siembra, el mulch, el orillado o la limpieza. Así cada visita y cada extra aprobado son fáciles de identificar.',
    details: [
      'En un proyecto, describe la jardinera, el área de siembra u otro lugar, y anota por separado las cantidades de plantas, mulch, tierra y retiro de desechos cuando sea útil. En una ruta, muestra las fechas o el número de visitas que incluye la factura.',
      'Anota en la descripción los cambios por clima o los cambios que aprobó el cliente. Incluye los datos de tu negocio y del cliente, el número de factura, la fecha de vencimiento, el subtotal, el impuesto que aplique y el total.',
    ],
    lineItems: [
      { label: 'Visita semanal de césped', example: 'Rango de ejemplo: 1 visita × $35–$65' },
      { label: 'Poda de setos', example: 'Rango de ejemplo: 1 servicio × $55–$140' },
      { label: 'Instalación de mulch', example: 'Rango de ejemplo: 1 yarda cúbica × $45–$75' },
      {
        label: 'Limpieza de jardineras de temporada',
        example: 'Rango de ejemplo: 1 servicio × $150–$350',
      },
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
          'Anota las fechas o el número de visitas que cubre, la frecuencia acordada y el trabajo adicional aprobado durante el periodo.',
      },
    ],
    relatedTrades: ['cuidado-de-cesped', 'limpieza-de-piscinas'],
    priceContext:
      'Ejemplos ilustrativos de Florida. El tamaño del jardín, el acceso, la temporada, los materiales y la ciudad pueden cambiar el precio; usa tus propios precios acordados en una factura real.',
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
