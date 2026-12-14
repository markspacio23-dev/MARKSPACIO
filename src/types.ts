export type ProductCategory = 'Conjuntos' | 'Calzas' | 'Tops';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  color: string;
  sizes: string[];
  tag?: string;
  image: string;
  description: string;
}

export interface CartItem {
  product: Product;
  size: string;
  quantity: number;
}

export type ClientStage = 'Lead' | 'Interesada' | 'Cliente Frecuente' | 'Recuperar';

export interface Client {
  id: string;
  nombre: string;
  telefono: string;
  ciudad: string;
  etapa: ClientStage;
  totalGastado: number;
  ultimoPedido: string;
  notas: string;
}

export interface ChatMessage {
  id: string;
  de: 'c' | 'v';
  t: string;
  hora: string;
}

export interface Conversation {
  id: string;
  clienta: string;
  canal: 'WhatsApp' | 'Instagram' | 'AI Stylist';
  noLeidos: number;
  actualizado: string;
  msgs: ChatMessage[];
}

export type OrderStatus = 'Pendiente' | 'Confirmado' | 'Enviado' | 'Entregado';

export interface OrderItem {
  productId: string;
  name: string;
  size: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  clientId: string;
  clienteNombre: string;
  telefono: string;
  ciudad: string;
  direccion: string;
  metodoPago: 'Contra entrega' | 'Transferencia' | 'Giros Tigo';
  estado: OrderStatus;
  total: number;
  fecha: string;
  items: OrderItem[];
}

export interface CrmState {
  clients: Client[];
  conversations: Conversation[];
  orders: Order[];
}
