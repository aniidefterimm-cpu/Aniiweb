// Sunucu tarafı: sitedeki ürün listesini (js/data.js) aynen kullanır, böylece fiyatlar tek yerden yönetilir.
import './window.js';
import '../js/data.js';

export const { PRODUCTS, SHOP, CAMPAIGNS, cartTotals, applyCatalog } = globalThis;
