import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { mbarete, type MbareteDomain } from './mbareteAiCore.ts';
import type { Client, Conversation, Order, OrderItem, OrderStatus, Product } from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const HOST = '0.0.0.0';
const GEMINI_MODEL = 'gemini-4-hydrogen';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const CATALOG: Product[] = [
  {
    id: 'conj-lila',
    name: 'Conjunto Aura Lila',
    category: 'Conjuntos',
    price: 185000,
    color: 'Lila Lavanda',
    sizes: ['XS', 'S', 'M', 'L'],
    tag: 'Más vendido',
    image: '/src/assets/images/product_conjunto_lila_1797236256173.jpg',
    description:
      'Calza tiro alto con soporte suave y top acanalado sin costuras. Ideal para gym, pilates o funcional.',
  },
  {
    id: 'conj-rosa',
    name: 'Conjunto Luna Rosa',
    category: 'Conjuntos',
    price: 185000,
    color: 'Rosa Empolvado',
    sizes: ['XS', 'S', 'M', 'L'],
    tag: 'Edición firma',
    image: '/src/assets/images/product_conjunto_rosa_1797236255815.jpg',
    description:
      'Nuestro conjunto insignia en rosa empolvado. Compresión media, tela transpirable y calce impecable.',
  },
  {
    id: 'calza-negra',
    name: 'Calza Sculpt Negra',
    category: 'Calzas',
    price: 125000,
    color: 'Negro Mate',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tag: 'Básico esencial',
    image: '/src/assets/images/product_calza_negra_1797236255291.jpg',
    description:
      'Tiro alto moldeador, cero transparencia en sentadillas y acabado mate elegante para todo el día.',
  },
  {
    id: 'calza-lila',
    name: 'Calza Ribbed Lavanda',
    category: 'Calzas',
    price: 125000,
    color: 'Lavanda Suave',
    sizes: ['XS', 'S', 'M', 'L'],
    image: '/src/assets/images/product_calza_lila_1797236256505.jpg',
    description:
      'Textura acanalada ultrasuave con cintura ancha que no se baja ni enrolla durante el entrenamiento.',
  },
  {
    id: 'top-crema',
    name: 'Top Cruzado Marfil',
    category: 'Tops',
    price: 95000,
    color: 'Crema Marfil',
    sizes: ['XS', 'S', 'M', 'L'],
    tag: 'Nuevo ingreso',
    image: '/src/assets/images/product_top_crema_1797236255462.jpg',
    description:
      'Espalda cruzada con tiras delicadas y almohadillas removibles. Soporte ligero-medio con estética minimal.',
  },
  {
    id: 'conj-duo-rosa',
    name: 'Top & Calza Brisa',
    category: 'Tops',
    price: 95000,
    color: 'Rosa Claro',
    sizes: ['S', 'M', 'L'],
    image: '/src/assets/images/product_conjunto_rosa_1797236255815.jpg',
    description:
      'Top largo respirable de secado rápido diseñado para entrenar en el calor de Paraguay sin perder estilo.',
  },
];

// Estado en memoria compartido entre la tienda pública y el CRM interno
const clients: Client[] = [
  {
    id: 'cl-nati',
    nombre: 'Nati Cuevas',
    telefono: '+595 981 452 190',
    ciudad: 'Asunción',
    etapa: 'Interesada',
    totalGastado: 310000,
    ultimoPedido: '12/11/2026',
    notas: 'Le encantan los tonos lila y rosa. Consulta seguido por talle M.',
  },
  {
    id: 'cl-cami',
    nombre: 'Camila Benítez',
    telefono: '+595 971 334 802',
    ciudad: 'San Lorenzo',
    etapa: 'Cliente Frecuente',
    totalGastado: 680000,
    ultimoPedido: '04/12/2026',
    notas: 'Prefiere pago contra entrega en su trabajo. Siempre pide Conjuntos.',
  },
  {
    id: 'cl-sol',
    nombre: 'Sol Fernández',
    telefono: '+595 982 710 554',
    ciudad: 'Ciudad del Este',
    etapa: 'Recuperar',
    totalGastado: 125000,
    ultimoPedido: '19/09/2026',
    notas: 'Preguntó por envío al interior pero dejó de responder el mes pasado.',
  },
  {
    id: 'cl-vale',
    nombre: 'Valeria Gómez',
    telefono: '+595 994 218 661',
    ciudad: 'Luque',
    etapa: 'Lead',
    totalGastado: 0,
    ultimoPedido: '—',
    notas: 'Llegó desde Instagram buscando el Top Cruzado Marfil.',
  },
];

const conversations: Conversation[] = [
  {
    id: 'conv-nati',
    clienta: 'cl-nati',
    canal: 'WhatsApp',
    noLeidos: 1,
    actualizado: '10:42',
    msgs: [
      {
        id: 'm1',
        de: 'c',
        t: 'Holaaa! Tenés todavía el Conjunto Aura Lila en talle M?',
        hora: '10:38',
      },
      {
        id: 'm2',
        de: 'v',
        t: 'Hola Nati! Sí, nos quedan las últimas 2 unidades en talle M 💜 Sale Gs. 185.000.',
        hora: '10:40',
      },
      {
        id: 'm3',
        de: 'c',
        t: 'Mmm me encanta, pero no sé si llevar ese o solo la calza negra para ahorrar un poco este mes.',
        hora: '10:42',
      },
    ],
  },
  {
    id: 'conv-cami',
    clienta: 'cl-cami',
    canal: 'WhatsApp',
    noLeidos: 0,
    actualizado: 'Ayer',
    msgs: [
      {
        id: 'm4',
        de: 'c',
        t: 'Recibí mi Conjunto Luna Rosa! Queda demasiado lindo, gracias 💗',
        hora: '17:15',
      },
      {
        id: 'm5',
        de: 'v',
        t: 'Qué alegría Cami! Cualquier cosa cuando quieras sumar un top marfil avisame nomás.',
        hora: '17:22',
      },
    ],
  },
  {
    id: 'conv-sol',
    clienta: 'cl-sol',
    canal: 'Instagram',
    noLeidos: 0,
    actualizado: '02/12',
    msgs: [
      {
        id: 'm6',
        de: 'c',
        t: 'Cuánto sale el envío a Ciudad del Este por la Calza Ribbed Lavanda?',
        hora: '14:10',
      },
      {
        id: 'm7',
        de: 'v',
        t: 'Hola Sol! El envío a CDE sale Gs. 25.000 por encomienda y te llega en 24-48 hs.',
        hora: '14:18',
      },
      {
        id: 'm8',
        de: 'c',
        t: 'Dale, te aviso a fin de mes!',
        hora: '14:25',
      },
    ],
  },
  {
    id: 'conv-vale',
    clienta: 'cl-vale',
    canal: 'AI Stylist',
    noLeidos: 1,
    actualizado: '09:15',
    msgs: [
      {
        id: 'm9',
        de: 'c',
        t: 'Con qué puedo combinar el Top Cruzado Marfil para ir al gym?',
        hora: '09:15',
      },
    ],
  },
];

const orders: Order[] = [
  {
    id: 'LR-1042',
    clientId: 'cl-cami',
    clienteNombre: 'Camila Benítez',
    telefono: '+595 971 334 802',
    ciudad: 'San Lorenzo',
    direccion: 'Av. Mcal. Estigarribia km 11',
    metodoPago: 'Contra entrega',
    estado: 'Enviado',
    total: 185000,
    fecha: '04/12/2026',
    items: [
      {
        productId: 'conj-rosa',
        name: 'Conjunto Luna Rosa',
        size: 'S',
        quantity: 1,
        price: 185000,
      },
    ],
  },
  {
    id: 'LR-1041',
    clientId: 'cl-nati',
    clienteNombre: 'Nati Cuevas',
    telefono: '+595 981 452 190',
    ciudad: 'Asunción',
    direccion: 'Barrio Villa Morra, calle Quesada 420',
    metodoPago: 'Transferencia',
    estado: 'Entregado',
    total: 220000,
    fecha: '12/11/2026',
    items: [
      {
        productId: 'calza-negra',
        name: 'Calza Sculpt Negra',
        size: 'M',
        quantity: 1,
        price: 125000,
      },
      {
        productId: 'top-crema',
        name: 'Top Cruzado Marfil',
        size: 'M',
        quantity: 1,
        price: 95000,
      },
    ],
  },
  {
    id: 'LR-1040',
    clientId: 'cl-sol',
    clienteNombre: 'Sol Fernández',
    telefono: '+595 982 710 554',
    ciudad: 'Ciudad del Este',
    direccion: 'Km 4, Av. San Blas',
    metodoPago: 'Giros Tigo',
    estado: 'Entregado',
    total: 125000,
    fecha: '19/09/2026',
    items: [
      {
        productId: 'calza-lila',
        name: 'Calza Ribbed Lavanda',
        size: 'M',
        quantity: 1,
        price: 125000,
      },
    ],
  },
];

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function todayDate(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function formatGs(amount: number): string {
  return `Gs. ${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

const app = express();
app.use(express.json());

// Catálogo público
app.get('/api/catalog', (_req, res) => {
  res.json(CATALOG);
});

// ==========================================
// MOTOR DETERMINISTA: MBARETE AI V3
// ==========================================
app.get('/api/mbarete/state', (_req, res) => {
  res.json({ rules: mbarete.getRules() });
});

app.post('/api/mbarete/query', (req, res) => {
  const mensaje = String(req.body?.mensaje ?? '').trim();
  const dominio: MbareteDomain = req.body?.dominio === 'crm' ? 'crm' : 'tienda';
  if (!mensaje) {
    return res.status(400).json({ error: 'Escribí una consulta para probar Mbarete AI V3.' });
  }
  const result = mbarete.query(mensaje, dominio);
  return res.json(result);
});

app.post('/api/mbarete/feedback', (req, res) => {
  const frase = String(req.body?.frase ?? '').trim();
  const etiqueta = String(req.body?.etiqueta ?? '').trim();
  const dominio: MbareteDomain = req.body?.dominio === 'crm' ? 'crm' : 'tienda';
  const respuesta = typeof req.body?.respuesta === 'string' ? req.body.respuesta : undefined;

  const outcome = mbarete.learn(frase, etiqueta, dominio, respuesta);
  if (outcome.ok === false) {
    return res.status(outcome.status).json({ error: outcome.error });
  }
  return res.status(201).json(outcome.rule);
});

// ==========================================
// API 1: IA STYLIST (Para la tienda pública)
// ==========================================
app.post('/api/tienda_chat', async (req, res) => {
  const mensaje = String(req.body?.mensaje ?? '').trim();
  if (!mensaje) {
    return res.status(400).json({ error: 'Escribí un mensaje para consultar con Luna Rosa AI Stylist.' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      error: 'La clave GEMINI_API_KEY no está configurada en el servidor.',
    });
  }

  const prompt = `Clienta: ${mensaje}\nRespuesta:`;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: `Eres Luna Rosa AI Stylist, la asistente virtual de la tienda de ropa deportiva femenina "Luna Rosa Store" en Paraguay.
Habla con amabilidad, emojis (💗, 🌙, ✨) y un toque natural de jopara paraguayo (por ejemplo: "che", "nambre", "ite", "re", "nomás", "kp" con buen gusto y respeto, siempre elegante y cercana).
Catálogo y precios oficiales:
- Conjuntos: Gs. 185.000 (Conjunto Aura Lila, Conjunto Luna Rosa)
- Calzas: Gs. 125.000 (Calza Sculpt Negra, Calza Ribbed Lavanda)
- Tops: Gs. 95.000 (Top Cruzado Marfil, Top & Calza Brisa)
Envíos a todo el país (Asunción, Gran Asunción e interior por encomienda). Talles XS al XL según prenda.
Responde corto, cálido y directo (máximo 2 a 4 oraciones).`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const respuesta = (response.text ?? '').trim();
    if (!respuesta) {
      return res.status(502).json({ error: 'La IA no devolvió respuesta.' });
    }
    return res.json({ respuesta });
  } catch (err) {
    console.error('[tienda_chat] Error:', err);
    return res.status(502).json({
      error: 'No se pudo conectar con Luna Rosa AI en este momento.',
    });
  }
});

// ==========================================
// API 2: ASISTENTE CRM (Para el panel interno)
// ==========================================
app.post('/api/crm_sugerir', async (req, res) => {
  const historial = String(req.body?.historial ?? '').trim();
  const clienta = String(req.body?.clienta ?? 'la clienta').trim();

  if (!historial) {
    return res.status(400).json({ error: 'No hay historial de conversación para analizar.' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      error: 'La clave GEMINI_API_KEY no está configurada en el servidor.',
    });
  }

  const prompt = `Clienta: ${clienta}
Historial:
${historial}

Genera únicamente el mensaje sugerido listo para enviarle a la clienta:`;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: `Eres el asistente estratégico de ventas del CRM de "Luna Rosa Store" (ropa deportiva femenina en Paraguay).
Precios: Conjuntos Gs. 185.000, Calzas Gs. 125.000, Tops Gs. 95.000. Envíos a todo Paraguay.
Tu tarea es redactar una respuesta amable, cercana y estratégica para cerrar la venta o recuperar a la clienta. Usa un toque natural paraguayo sin exagerar y pocos emojis (💗, 🌙, ✨).
Devuelve SOLO el texto del mensaje listo para copiar/enviar, sin comillas ni encabezados. Máximo 3 oraciones.`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const respuesta = (response.text ?? '').trim();
    if (!respuesta) {
      return res.status(502).json({ error: 'La IA no devolvió sugerencia.' });
    }
    return res.json({ respuesta });
  } catch (err) {
    console.error('[crm_sugerir] Error:', err);
    return res.status(502).json({
      error: 'Error al consultar el núcleo de sugerencias CRM.',
    });
  }
});

// ==========================================
// API CRM Y PEDIDOS UNIFICADOS
// ==========================================
app.get('/api/crm/state', (_req, res) => {
  res.json({ clients, conversations, orders });
});

app.post('/api/orders', (req, res) => {
  const { clienteNombre, telefono, ciudad, direccion, metodoPago, items } = req.body ?? {};
  const cleanName = String(clienteNombre ?? '').trim();
  const cleanPhone = String(telefono ?? '').trim();
  const cleanCity = String(ciudad ?? '').trim();
  const cleanAddress = String(direccion ?? '').trim();
  const orderItems: OrderItem[] = Array.isArray(items) ? items : [];

  if (!cleanName || !cleanPhone || !cleanCity || orderItems.length === 0) {
    return res.status(400).json({ error: 'Completa nombre, teléfono, ciudad y al menos un producto.' });
  }

  const total = orderItems.reduce((acc, item) => acc + Number(item.price) * Number(item.quantity), 0);
  const fecha = todayDate();
  const orderId = `LR-${1043 + orders.length}`;

  let client = clients.find(
    (c) =>
      c.telefono.replace(/\D/g, '') === cleanPhone.replace(/\D/g, '') ||
      c.nombre.toLowerCase() === cleanName.toLowerCase()
  );

  if (!client) {
    client = {
      id: `cl-${Date.now()}`,
      nombre: cleanName,
      telefono: cleanPhone,
      ciudad: cleanCity,
      etapa: 'Lead',
      totalGastado: total,
      ultimoPedido: fecha,
      notas: `Pedido inicial desde la tienda web (${orderId}).`,
    };
    clients.unshift(client);
  } else {
    client.totalGastado += total;
    client.ultimoPedido = fecha;
    client.ciudad = cleanCity;
    if (client.etapa === 'Lead' || client.etapa === 'Recuperar') {
      client.etapa = 'Interesada';
    }
  }

  const newOrder: Order = {
    id: orderId,
    clientId: client.id,
    clienteNombre: client.nombre,
    telefono: cleanPhone,
    ciudad: cleanCity,
    direccion: cleanAddress || 'A coordinar por WhatsApp',
    metodoPago: metodoPago || 'Contra entrega',
    estado: 'Pendiente',
    total,
    fecha,
    items: orderItems,
  };
  orders.unshift(newOrder);

  // Registrar automáticamente en el hilo CRM de la clienta
  const resumenItems = orderItems.map((i) => `${i.quantity}× ${i.name} (${i.size})`).join(', ');
  let conv = conversations.find((cv) => cv.clienta === client!.id);
  const msgText = `Nuevo pedido web ${orderId}: ${resumenItems}. Total: ${formatGs(total)} (${newOrder.metodoPago} · ${cleanCity}).`;

  if (!conv) {
    conv = {
      id: `conv-${Date.now()}`,
      clienta: client.id,
      canal: 'WhatsApp',
      noLeidos: 1,
      actualizado: nowTime(),
      msgs: [
        {
          id: `m-${Date.now()}`,
          de: 'c',
          t: msgText,
          hora: nowTime(),
        },
      ],
    };
    conversations.unshift(conv);
  } else {
    conv.msgs.push({
      id: `m-${Date.now()}`,
      de: 'c',
      t: msgText,
      hora: nowTime(),
    });
    conv.noLeidos += 1;
    conv.actualizado = nowTime();
  }

  return res.status(201).json(newOrder);
});

app.post('/api/crm/conversations/:id/messages', (req, res) => {
  const conv = conversations.find((c) => c.id === req.params.id);
  if (!conv) {
    return res.status(404).json({ error: 'Conversación no encontrada.' });
  }
  const text = String(req.body?.t ?? '').trim();
  const de: 'c' | 'v' = req.body?.de === 'c' ? 'c' : 'v';
  if (!text) {
    return res.status(400).json({ error: 'Mensaje vacío.' });
  }
  const message = {
    id: `m-${Date.now()}`,
    de,
    t: text,
    hora: nowTime(),
  };
  conv.msgs.push(message);
  conv.actualizado = message.hora;
  if (de === 'v') {
    conv.noLeidos = 0;
  }
  return res.status(201).json(message);
});

app.post('/api/crm/conversations/:id/read', (req, res) => {
  const conv = conversations.find((c) => c.id === req.params.id);
  if (conv) {
    conv.noLeidos = 0;
  }
  return res.json({ ok: true });
});

app.patch('/api/crm/clients/:id', (req, res) => {
  const client = clients.find((c) => c.id === req.params.id);
  if (!client) {
    return res.status(404).json({ error: 'Clienta no encontrada.' });
  }
  if (req.body?.etapa) client.etapa = req.body.etapa;
  if (typeof req.body?.notas === 'string') client.notas = req.body.notas;
  return res.json(client);
});

app.patch('/api/crm/orders/:id', (req, res) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Pedido no encontrado.' });
  }
  const validStatuses: OrderStatus[] = ['Pendiente', 'Confirmado', 'Enviado', 'Entregado'];
  if (validStatuses.includes(req.body?.estado)) {
    order.estado = req.body.estado;
  }
  return res.json(order);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log('=====================================================');
    console.log('   LUNA ROSA CORP - NUCLEO MAESTRO INICIADO          ');
    console.log(`   Tienda Publica: http://${HOST}:${PORT}/           `);
    console.log(`   CRM Interno:    http://${HOST}:${PORT}/admin      `);
    console.log('=====================================================');
  });
}

startServer().catch((err) => {
  console.error('Error al iniciar servidor:', err);
  process.exit(1);
});
