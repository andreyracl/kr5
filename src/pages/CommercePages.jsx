import { useState, useRef } from 'react';
import {
  Heart,
  Package,
  PackageOpen,
  ArrowRight,
  ShoppingCart,
  UserRound,
  PencilLine,
  Mail,
  Phone,
  MapPin,
  ChevronRight,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { findProduct } from '../data';
import { useShop } from '../store';
import {
  calculate,
  money,
  validateProfile,
  validateCheckout,
  dateBounds,
  times,
  payments,
} from '../utils';
import { Empty, Totals, Image } from '../ui';

const dateRu = (date) =>
  new Date(date).toLocaleDateString('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
function useForm(initial, validate, onSuccess) {
  const [values, setValues] = useState(initial);
  const [tried, setTried] = useState(false);
  const summary = useRef(null);
  const errors = tried ? validate(values) : {};
  function field(name) {
    return {
      name,
      id: name,
      value: values[name],
      'aria-invalid': !!errors[name],
      'aria-describedby': errors[name] ? name + '-error' : undefined,
      onChange: (e) =>
        setValues({
          ...values,
          [name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
        }),
    };
  }
  function submit(e) {
    e.preventDefault();
    if (Object.keys(validate(values)).length) {
      setTried(true);
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }
    setTried(false);
    onSuccess(values);
  }
  const alert = Object.keys(errors).length > 0 && (
    <div className="errors" role="alert" ref={summary} tabIndex="-1">
      <strong>Проверьте поля формы</strong>
      {Object.entries(errors).map(([name, msg]) => (
        <button type="button" key={name} onClick={() => document.getElementById(name)?.focus()}>
          {msg}
        </button>
      ))}
    </div>
  );
  return { values, field, errors, submit, alert };
}
function ErrorText({ form, name }) {
  return form.errors[name] ? (
    <span className="error" id={name + '-error'}>
      {form.errors[name]}
    </span>
  ) : null;
}
function ContactsForm({ form }) {
  return (
    <div className="stack">
      <label>
        Имя
        <input
          {...form.field('name')}
          autoComplete="name"
          required
          maxLength={60}
          placeholder="Андрей"
        />
        <ErrorText form={form} name="name" />
      </label>
      <div className="pair">
        <label>
          Телефон
          <input
            {...form.field('phone')}
            type="tel"
            autoComplete="tel"
            required
            maxLength={30}
            placeholder="+7 999 123-45-67"
          />
          <ErrorText form={form} name="phone" />
        </label>
        <label>
          Электронная почта
          <input
            {...form.field('email')}
            type="email"
            autoComplete="email"
            required
            maxLength={100}
            placeholder="mail@example.ru"
          />
          <ErrorText form={form} name="email" />
        </label>
      </div>
    </div>
  );
}
function ProfileEditor({ onClose }) {
  const { state, dispatch, notify } = useShop();
  const form = useForm(
    state.profile,
    (values) => {
      const errors = validateProfile(values);
      if (values.address.trim() && values.address.trim().length < 5)
        errors.address = 'Укажите улицу и дом.';
      return errors;
    },
    (data) => {
      dispatch({ type: 'profile', data });
      notify('Профиль сохранён');
      onClose();
    },
  );
  return (
    <form className="stack profile-editor" onSubmit={form.submit} noValidate>
      {form.alert}
      <ContactsForm form={form} />
      <label>
        Адрес доставки в Москве
        <input
          {...form.field('address')}
          autoComplete="street-address"
          maxLength={250}
          placeholder="Улица, дом, квартира — необязательно"
        />
        <ErrorText form={form} name="address" />
      </label>
      <p>Данные сохраняются в этом браузере и подставляются при оформлении заказа.</p>
      <div className="actions">
        <button className="button">Сохранить профиль</button>
        <button type="button" className="link" onClick={onClose}>
          Отмена
        </button>
      </div>
    </form>
  );
}

function RecentOrders({ orders }) {
  return (
    <section className="panel recent-orders">
      <div className="between">
        <h2>Последние заказы</h2>
        {orders.length > 0 && (
          <a href="#/orders" className="link">
            Все заказы <ChevronRight />
          </a>
        )}
      </div>
      {orders.length === 0 ? (
        <div className="new-customer">
          <div className="parcel">
            <PackageOpen aria-hidden="true" />
          </div>
          <div>
            <h3>Заказов пока нет</h3>
            <p>Здесь появятся ваши покупки.</p>
          </div>
          <a className="button soft" href="#/catalog">
            В каталог <ArrowRight />
          </a>
        </div>
      ) : (
        orders.slice(0, 3).map((order) => {
          const product = findProduct(order.items[0].id);
          return (
            <a
              key={order.id}
              href={'#/orders?id=' + encodeURIComponent(order.id)}
              className="recent-row"
            >
              <Image product={product} />
              <div>
                <strong>№ {order.id}</strong>
                <p>{dateRu(order.createdAt)}</p>
              </div>
              <span className="saving">Принят</span>
              <strong>{money(order.total)}</strong>
              <ChevronRight />
            </a>
          );
        })
      )}
    </section>
  );
}

export function Profile() {
  const {
    state: { profile, orders, favorites },
    cart,
  } = useShop();
  const [editing, setEditing] = useState(false);
  const editButton = useRef(null);
  const initials = profile.name
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();
  const sections = [
    ['#/profile', UserRound, 'Мой профиль'],
    ['#/orders', Package, 'Мои заказы', orders.length],
    ['#/favorites', Heart, 'Избранное', favorites.length],
    ['#/cart', ShoppingCart, 'Корзина', cart.reduce((n, p) => n + p.quantity, 0)],
  ];
  function closeEditor() {
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus());
  }
  return (
    <>
      <h1>Личный кабинет</h1>
      <div className="account">
        <aside className="panel account-menu" aria-label="Разделы личного кабинета">
          <div className="identity">
            <span className="avatar" aria-hidden="true">
              {initials || <UserRound />}
            </span>
            <div>
              <strong>{profile.name || 'Гость'}</strong>
              <p>{profile.email || 'Профиль покупателя'}</p>
            </div>
          </div>
          <div className="account-links">
            {sections.map(([url, Icon, label, count]) => (
              <a key={url} href={url} aria-current={url === '#/profile' ? 'page' : undefined}>
                <Icon aria-hidden="true" />
                {label}
                {count !== undefined && <span>{count}</span>}
              </a>
            ))}
          </div>
        </aside>
        <div className="stack">
          <section className="panel personal">
            <div className="between">
              <h2>Личные данные</h2>
              {!editing && (
                <button
                  className="link"
                  ref={editButton}
                  onClick={() => {
                    setEditing(true);
                    requestAnimationFrame(() => document.getElementById('name')?.focus());
                  }}
                >
                  <PencilLine /> Редактировать
                </button>
              )}
            </div>
            {editing ? (
              <ProfileEditor onClose={closeEditor} />
            ) : (
              <dl className="personal-data">
                {[
                  [UserRound, 'Имя', profile.name, 'Не указано'],
                  [Phone, 'Телефон', profile.phone, 'Не указан'],
                  [Mail, 'Электронная почта', profile.email, 'Не указана'],
                  [MapPin, 'Адрес доставки', profile.address, 'Не указан'],
                ].map(([Icon, label, value, empty]) => (
                  <div key={label}>
                    <dt>
                      <Icon aria-hidden="true" />
                      {label}
                    </dt>
                    <dd>{value || empty}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
          <RecentOrders orders={orders} />
        </div>
      </div>
    </>
  );
}

function Items({ items }) {
  return (
    <div className="items">
      {items.map((p) => (
        <div key={p.id}>
          <a href={'#/product/' + p.id}>
            {p.name}
            <small>
              {p.quantity} × {money(p.price)}
            </small>
          </a>
          <strong>{money(p.price * p.quantity)}</strong>
        </div>
      ))}
    </div>
  );
}
const hints = {
  card: 'Оплатите картой через терминал при получении.',
  sbp: 'При получении отсканируйте QR-код в приложении банка.',
  cash: 'По желанию укажите сумму, чтобы рассчитать сдачу.',
};
export function Checkout({ buy }) {
  const { state, cart, placeOrder } = useShop();
  const [done, setDone] = useState(null);
  const direct = findProduct(buy);
  const items = buy === null ? cart : direct?.available ? [{ ...direct, quantity: 1 }] : [];
  const totalsFor = (v) => calculate(items, direct ? '' : state.promo, v.delivery);
  const form = useForm(
    {
      ...state.profile,
      delivery: 'pickup',
      date: '',
      time: '',
      payment: 'card',
      cash: '',
      comment: '',
      agree: false,
    },
    (values) => validateCheckout(values, totalsFor(values).total),
    (values) => {
      const order = placeOrder(values, direct);
      if (order) {
        setDone(order);
        window.scrollTo(0, 0);
      }
    },
  );
  const { values: v, field } = form;
  const totals = totalsFor(v);
  const { min, max } = dateBounds();
  if (done)
    return (
      <section className="empty panel success">
        <CheckCircle2 size={54} />
        <h1>Заказ оформлен</h1>
        <h3>
          № {done.id} · {money(done.total)}
        </h3>
        <p>
          {done.customer.delivery === 'pickup' ? 'Самовывоз' : 'Доставка'} · {dateRu(done.customer.date)}
          , {done.customer.time}
        </p>
        <p>Заказ сохранён в этом браузере. Деньги не списаны.</p>
        <a className="button" href="#/orders">
          История заказов
        </a>
      </section>
    );
  if (!items.length) return <Empty title={buy === null ? 'Корзина пуста' : 'Товар недоступен'} />;
  return (
    <>
      <h1>Оформление заказа</h1>
      <form onSubmit={form.submit} noValidate className="commerce">
        <div className="stack">
          {form.alert}
          <section className="panel stack">
            <h2>Контакты</h2>
            <ContactsForm form={form} />
          </section>
          <section className="panel stack">
            <h2>Получение</h2>
            <label>
              Способ получения
              <select {...field('delivery')}>
                <option value="pickup">Самовывоз</option>
                <option value="courier">Курьером по Москве</option>
              </select>
            </label>
            {v.delivery === 'pickup' ? (
              <a className="link" href="#/contacts" target="_blank">
                Москва, просп. Вернадского, 113
              </a>
            ) : (
              <label>
                Адрес доставки
                <input
                  {...field('address')}
                  placeholder="Улица, дом, квартира"
                  autoComplete="street-address"
                  maxLength={250}
                  required
                />
                <ErrorText form={form} name="address" />
              </label>
            )}
            <div className="pair">
              <label>
                Дата получения
                <input {...field('date')} type="date" min={min} max={max} required />
                <ErrorText form={form} name="date" />
              </label>
              <label>
                Время получения
                <select {...field('time')} required>
                  <option value="">Выберите время</option>
                  {times.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <ErrorText form={form} name="time" />
              </label>
            </div>
            <label>
              Комментарий к заказу
              <textarea {...field('comment')} rows={3} maxLength={1000} placeholder="Необязательно" />
            </label>
          </section>
          <section className="panel stack">
            <h2>Оплата при получении</h2>
            <label>
              Способ оплаты
              <select {...field('payment')}>
                {Object.entries(payments).map(([key, title]) => (
                  <option value={key} key={key}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
            <p>{hints[v.payment]}</p>
            {v.payment === 'cash' && (
              <label>
                Сумма наличными, ₽
                <input
                  {...field('cash')}
                  type="number"
                  min={totals.total}
                  inputMode="numeric"
                  placeholder="Без сдачи"
                />
                <ErrorText form={form} name="cash" />
                {v.cash !== '' && +v.cash >= totals.total && (
                  <span className="saving" role="status">
                    Сдача {money(+v.cash - totals.total)}
                  </span>
                )}
              </label>
            )}
          </section>
        </div>
        <aside className="panel stack summary">
          <h2>Ваш заказ</h2>
          <Items items={items} />
          <Totals totals={totals} checkout />
          <label className="check">
            <input {...field('agree')} type="checkbox" checked={v.agree} required />
            Согласен на сохранение данных заказа в этом браузере
          </label>
          <ErrorText form={form} name="agree" />
          <button className="button">Подтвердить заказ</button>
          <a className="link" href={direct ? '#/product/' + buy : '#/cart'}>
            {direct ? 'Вернуться к товару' : 'Изменить корзину'}
          </a>
        </aside>
      </form>
    </>
  );
}
export function Orders({ selectedId }) {
  const { state, dispatch, notify } = useShop();
  const selected = state.orders.find((order) => order.id === selectedId);
  const orders = selected ? [selected] : state.orders;
  function repeat(items) {
    dispatch({ type: 'repeat', items });
    notify('Доступные товары добавлены по текущим ценам');
    location.hash = '/cart';
  }
  return (
    <>
      <div className="between heading">
        <h1>{selected ? 'Детали заказа' : 'История заказов'}</h1>
        <a href={selected ? '#/orders' : '#/profile'} className="link">
          {selected ? 'Все заказы' : 'Личный кабинет'}
        </a>
      </div>
      {!state.orders.length ? (
        <Empty title="Заказов пока нет" />
      ) : (
        <div className="stack">
          {orders.map((order) => {
            const c = order.customer;
            return (
              <article className="panel order" key={order.id}>
                <div className="stack">
                  <h2>№ {order.id}</h2>
                  <span className="saving">Принят · {dateRu(order.createdAt)}</span>
                  <p>
                    {c.delivery === 'pickup'
                      ? 'Самовывоз · просп. Вернадского, 113'
                      : 'Доставка · ' + c.address}
                  </p>
                  <p>
                    {dateRu(c.date)}, {c.time} ·{' '}
                    {Object.hasOwn(payments, c.payment) && payments[c.payment]}
                  </p>
                  {c.comment && <p>Комментарий — {c.comment}</p>}
                  <button
                    className="button soft"
                    disabled={!order.items.some((p) => findProduct(p.id)?.available)}
                    onClick={() => repeat(order.items)}
                  >
                    <RotateCcw />
                    Повторить заказ
                  </button>
                </div>
                <div>
                  <Items items={order.items} />
                  <Totals totals={order} checkout />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
