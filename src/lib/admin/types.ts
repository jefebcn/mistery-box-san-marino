import type { Drop } from "@/lib/types";

export type OrderStatus = "in_attesa_pagamento" | "pagato" | "spedito" | "pronto_ritiro" | "consegnato" | "annullato";
export type OrderFulfillment = "spedizione" | "ritiro_pepitos" | "ritiro_mik" | "banco_pepitos" | "banco_mik";

export interface AdminOrder {
  id: string;
  code: string;
  channel: "online" | "negozio";
  fulfillment: OrderFulfillment;
  status: OrderStatus;
  dropNumber: number | null;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  province: string;
  country: string;
  notes: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  createdAt: string;
  items: { tierName: string; qty: number; unitPriceCents: number; size: string | null; fit: string | null }[];
}

export interface AdminOverview {
  drop: Drop | null;
  sold: { online: number; negozio: number };
  revenueCents: number;
  todo: { waitingPayment: number; toShip: number; toPrepare: number; readyForPickup: number };
  subscribers: number;
}

export interface AdminDrop extends Drop {
  orders: number;
}

export interface Subscriber {
  email: string;
  source: string;
  createdAt: string;
}
