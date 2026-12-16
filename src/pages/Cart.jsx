import { useState, useRef } from 'react';
import { Plus, Minus, Trash2, ArrowRight } from 'lucide-react';
import { calculate, promoResult, money } from '../utils';
import { useShop } from '../store';
import { Image, Totals, Empty } from '../ui';

function Promo({ totals }) {
  const { state, dispatch, notify } = useShop();
  const [code, setCode] = useState(state.promo);
  const [error, setError] = useState('');
  function apply(e) {
    e.preventDefault();
    const result = promoResult(code, totals.subtotal);
    setError(result.error || '');
    if (result.error) return;
    dispatch({ type: 'promo', code: result.code });
    setCode(result.code);
    notify('Промокод применён');
  }
  return (
    <form className="promo" onSubmit={apply}>
      <label htmlFor="promo">Промокод</label>
      <div className="row">
        <input
          id="promo"
          maxLength="20"
          placeholder="Введите код"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError('');
          }}
        />
        <button className="button soft">Применить</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {state.promo && (
        <>
          <button
            type="button"
            className="link"
            onClick={() => {
              dispatch({ type: 'promo', code: '' });
              setCode('');
              setError('');
              notify('Промокод удалён');
            }}
          >
            Удалить {state.promo}
          </button>
          {totals.promoError && <p role="alert">{totals.promoError}</p>}
        </>
      )}
      <details>
        <summary>Доступные промокоды</summary>
        <p>RESTOK10 даёт скидку 10%. TECH15 даёт 15% при покупке от 50 000 ₽. Можно выбрать один код.</p>
      </details>
    </form>
  );
}
function Quantity({ item: p }) {
  const { dispatch } = useShop();
  const [draft, setDraft] = useState(null);
  const set = (quantity) => dispatch({ type: 'quantity', id: p.id, quantity });
  return (
    <div className="stepper">
      <button
        className="icon"
        aria-label={'Уменьшить — ' + p.name}
        disabled={p.quantity <= 1}
        onClick={() => set(p.quantity - 1)}
      >
        <Minus />
      </button>
      <input
        aria-label={'Количество — ' + p.name}
        type="number"
        min="1"
        max="20"
        inputMode="numeric"
        value={draft ?? p.quantity}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const value = e.target.value;
          setDraft(value);
          if (value) set(+value);
        }}
        onBlur={() => {
          if (draft === '') set(1);
          setDraft(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.target.blur();
        }}
      />
      <button
        className="icon"
        aria-label={'Увеличить — ' + p.name}
        disabled={p.quantity >= 20}
        onClick={() => set(p.quantity + 1)}
      >
        <Plus />
      </button>
    </div>
  );
}
export default function Cart() {
  const { cart, state, dispatch, notify } = useShop();
  const dialog = useRef(null);
  const totals = calculate(cart, state.promo);
  return (
    <>
      <div className="between heading">
        <h1>Корзина</h1>
        {cart.length > 0 && (
          <button className="link" onClick={() => dialog.current.showModal()}>
            <Trash2 />
            Очистить корзину
          </button>
        )}
      </div>
      {!cart.length ? (
        <Empty title="Корзина пуста" />
      ) : (
        <div className="commerce">
          <section className="panel lines">
            {cart.map((p) => (
              <article className="line" key={p.id}>
                <a className="item" href={'#/product/' + p.id}>
                  <Image product={p} />
                  <div>
                    <h3>{p.name}</h3>
                    <p>{p.specification}</p>
                    <small>{money(p.price)} за шт.</small>
                  </div>
                </a>
                <Quantity item={p} />
                <strong>{money(p.price * p.quantity)}</strong>
                <button
                  className="icon remove"
                  aria-label={'Удалить — ' + p.name}
                  onClick={() => {
                    dispatch({ type: 'remove', id: p.id });
                    notify(p.name + ' удалён из корзины');
                  }}
                >
                  <Trash2 />
                </button>
              </article>
            ))}
          </section>
          <aside className="panel stack summary">
            <h2>Ваш заказ</h2>
            <Promo totals={totals} />
            <Totals totals={totals} />
            <a className="button" href="#/checkout">
              Оформить заказ <ArrowRight />
            </a>
          </aside>
        </div>
      )}
      <dialog ref={dialog} aria-labelledby="confirm-title">
        <h2 id="confirm-title">Очистить корзину?</h2>
        <p>Из корзины будут удалены все товары и промокод.</p>
        <div className="actions">
          <button className="button soft" onClick={() => dialog.current.close()}>
            Отмена
          </button>
          <button
            className="button"
            onClick={() => {
              dialog.current.close();
              dispatch({ type: 'clear' });
              notify('Корзина очищена');
            }}
          >
            Очистить
          </button>
        </div>
      </dialog>
    </>
  );
}
