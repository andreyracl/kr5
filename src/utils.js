const rub = [0, 2].map(
  (digits) =>
    new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }),
);
export const money = (n) => rub[Number(!Number.isInteger(n))].format(n);

const normalize = (s) =>
  s
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[^а-яa-z0-9]+/g, ' ')
    .trim();

// Допускаем одну вставку, удаление, замену или перестановку соседних букв.
function similar(a, b) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1 || /\d/.test(a + b)) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length)
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}
export function filterProducts(list, filters) {
  const { query, category, condition, maxPrice, stock, sort } = filters;
  const words = normalize(query).split(' ').filter(Boolean);
  const result = list.filter((p) => {
    if (
      (category && p.category !== category) ||
      (condition && p.condition !== condition) ||
      (maxPrice !== '' && p.price > Number(maxPrice)) ||
      (stock && !p.available)
    )
      return false;
    const text = normalize(
      [p.name, p.category, p.specification, p.description, p.alias, p.condition].join(' '),
    );
    const parts = text.split(' ');
    const compact = text.replaceAll(' ', '');
    return words.every(
      (w) => text.includes(w) || compact.includes(w) || parts.some((part) => similar(w, part)),
    );
  });
  if (sort === 'asc') result.sort((a, b) => a.price - b.price);
  if (sort === 'desc') result.sort((a, b) => b.price - a.price);
  if (sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return result;
}
export const promos = { RESTOK10: { min: 0, percent: 10 }, TECH15: { min: 50000, percent: 15 } };
export function promoResult(value, sum) {
  const code = value.trim().toUpperCase();
  if (!Object.hasOwn(promos, code))
    return { discount: 0, error: code ? 'Такого промокода нет.' : 'Введите промокод.' };
  const { min, percent } = promos[code];
  if (sum < min) return { discount: 0, error: code + ' действует при сумме от ' + money(min) + '.' };
  return { code, discount: Math.round((sum * percent) / 100) };
}
export function calculate(items, promo = '', delivery = 'pickup') {
  const sumBy = (key) => items.reduce((sum, p) => sum + p[key] * p.quantity, 0);
  const original = sumBy('oldPrice'),
    subtotal = sumBy('price');
  const { discount, error } = promo ? promoResult(promo, subtotal) : { discount: 0 };
  const shipping = delivery === 'courier' && subtotal < 5000 ? 300 : 0;
  return {
    original,
    subtotal,
    shipping,
    discount,
    promo: discount ? promo : '',
    promoError: error,
    total: subtotal - discount + shipping,
  };
}

export const times = ['10:00–12:00', '12:00–14:00', '14:00–16:00', '16:00–18:00', '18:00–20:00'];
export const payments = { card: 'Картой', sbp: 'СБП', cash: 'Наличными' };
export function dateBounds() {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(new Date());
  const after = (days) => new Date(Date.parse(today) + days * 86400000).toISOString().slice(0, 10);
  return { min: after(1), max: after(60) };
}
export function validateProfile(v) {
  const errors = {};
  if ((v.name.match(/\p{L}/gu) || []).length < 2) errors.name = 'Укажите имя из двух или более букв.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
    errors.email = 'Проверьте адрес электронной почты.';
  if (!/^\+?[\d\s()–-]+$/.test(v.phone.trim()) || !/^[78]\d{10}$/.test(v.phone.replace(/\D/g, '')))
    errors.phone = 'Введите 11 цифр, начиная с 7 или 8.';
  return errors;
}
export function validateCheckout(v, total) {
  const errors = validateProfile(v);
  const { min, max } = dateBounds();
  if (v.delivery === 'courier' && v.address.trim().length < 5) errors.address = 'Укажите улицу и дом.';
  if (!v.date || v.date < min || v.date > max)
    errors.date = 'Выберите дату в течение 60 дней, начиная с завтра.';
  if (!times.includes(v.time)) errors.time = 'Выберите время получения.';
  if (v.payment === 'cash' && v.cash !== '' && (!Number.isInteger(+v.cash) || +v.cash < total))
    errors.cash = 'Введите целую сумму не меньше ' + money(total) + '.';
  if (!v.agree) errors.agree = 'Подтвердите согласие для оформления.';
  return errors;
}
