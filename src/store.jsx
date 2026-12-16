import { createContext, useContext, useEffect, useReducer, useState, useRef } from 'react';
import { findProduct } from './data';
import { calculate, promos, validateCheckout } from './utils';

const key = 'restok:kr5:v1';
const Shop = createContext(null);
export const useShop = () => useContext(Shop);
const text = (value, n = 100) => (typeof value === 'string' ? value.trim().slice(0, n) : '');
const contacts = (v) => ({
  name: text(v?.name, 60),
  email: text(v?.email),
  phone: text(v?.phone, 30),
  address: text(v?.address, 250),
});
const empty = { cart: [], favorites: [], orders: [], profile: contacts(), promo: '' };
const array = (value) => (Array.isArray(value) ? value : []);
const allowedPromo = (value) => (typeof value === 'string' && Object.hasOwn(promos, value) ? value : '');
const validPrice = (value) => Number.isSafeInteger(value) && value >= 0;

function cleanCart(rows) {
  const quantities = new Map();
  for (const row of rows) {
    if (!findProduct(row?.id)?.available || !Number.isFinite(row.quantity) || row.quantity < 1) continue;
    const sum = (quantities.get(row.id) || 0) + Math.floor(row.quantity);
    quantities.set(row.id, Math.min(sum, 20));
  }
  return Array.from(quantities, ([id, quantity]) => ({ id, quantity }));
}
function validOrder(order) {
  return (
    text(order?.id) &&
    text(order.createdAt) &&
    Number.isFinite(Date.parse(order.createdAt)) &&
    ['original', 'subtotal', 'discount', 'shipping', 'total'].every((k) => validPrice(order[k])) &&
    order.customer &&
    ['date', 'time', 'payment', 'delivery', 'comment', 'address'].every(
      (k) => typeof order.customer[k] === 'string',
    ) &&
    Array.isArray(order.items) &&
    order.items.length > 0 &&
    order.items.every(
      (item) =>
        findProduct(item?.id) &&
        text(item.name) &&
        validPrice(item.price) &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0 &&
        item.quantity <= 20,
    )
  );
}
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved) return empty;
    const cart = cleanCart(array(saved.cart));
    return {
      cart,
      profile: contacts(saved.profile),
      promo: cart.length ? allowedPromo(saved.promo) : '',
      favorites: [...new Set(array(saved.favorites).filter(findProduct))],
      orders: array(saved.orders)
        .filter(validOrder)
        .slice(0, 50)
        .map((order) => ({ ...order, promo: text(order.promo, 20) })),
    };
  } catch {
    return empty;
  }
}
function reducer(state, action) {
  const { id } = action;
  switch (action.type) {
    case 'add':
      return { ...state, cart: cleanCart([...state.cart, { id, quantity: 1 }]) };
    case 'quantity':
      return {
        ...state,
        cart: state.cart.map((row) =>
          row.id === id
            ? { id, quantity: Math.min(20, Math.max(1, Math.trunc(action.quantity) || 1)) }
            : row,
        ),
      };
    case 'remove': {
      const cart = state.cart.filter((row) => row.id !== id);
      return { ...state, cart, promo: cart.length ? state.promo : '' };
    }
    case 'clear':
      return { ...state, cart: [], promo: '' };
    case 'promo':
      return { ...state, promo: allowedPromo(action.code) };
    case 'favorite':
      return {
        ...state,
        favorites: state.favorites.includes(id)
          ? state.favorites.filter((item) => item !== id)
          : [...state.favorites, id],
      };
    case 'profile':
      return { ...state, profile: contacts(action.data) };
    case 'order':
      return {
        ...state,
        orders: [action.order, ...state.orders].slice(0, 50),
        profile: { ...contacts(action.order.customer), address: state.profile.address },
        ...(action.direct ? {} : { cart: [], promo: '' }),
      };
    case 'repeat':
      return { ...state, cart: cleanCart([...state.cart, ...action.items]), promo: '' };
    default:
      return state;
  }
}
export function ShopProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, load);
  const [toast, setToast] = useState('');
  const [failed, setFailed] = useState(false);
  const timer = useRef();
  const pending = useRef(false);
  function notify(message) {
    clearTimeout(timer.current);
    setToast(message);
    timer.current = setTimeout(() => setToast(''), 3200);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      setFailed(false);
    } catch {
      setFailed(true);
    }
    pending.current = false;
  }, [state]);
  const cart = state.cart.map((row) => ({ ...findProduct(row.id), quantity: row.quantity }));
  function placeOrder(form, direct) {
    const items = direct ? [{ ...direct, quantity: 1 }] : cart;
    const totals = calculate(items, direct ? '' : state.promo, form.delivery);
    if (
      pending.current ||
      !items.length ||
      items.some((p) => !p.available) ||
      Object.keys(validateCheckout(form, totals.total)).length
    )
      return;
    pending.current = true;
    const order = {
      id: 'RS-' + Date.now().toString(36).toUpperCase(),
      createdAt: new Date().toISOString(),
      items: items.map(({ id, name, price, quantity }) => ({ id, name, price, quantity })),
      ...totals,
      customer: {
        ...contacts(form),
        delivery: form.delivery,
        address: form.delivery === 'courier' ? text(form.address, 250) : '',
        payment: form.payment,
        date: form.date,
        time: form.time,
        comment: text(form.comment, 1000),
      },
    };
    dispatch({ type: 'order', order, direct: !!direct });
    notify('Заказ сохранён в истории');
    return order;
  }
  return (
    <Shop.Provider value={{ state, cart, dispatch, notify, placeOrder }}>
      {failed && (
        <p className="warning" role="alert">
          Браузер запретил сохранение. Данные доступны только до перезагрузки страницы.
        </p>
      )}
      {children}
      <div role="status" className={'toast' + (toast ? ' shown' : '')}>
        {toast}
      </div>
    </Shop.Provider>
  );
}
