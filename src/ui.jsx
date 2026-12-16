import { ArrowRight, Heart, ShoppingCart, Check, PackageOpen } from 'lucide-react';
import { useShop } from './store';
import { money } from './utils';
import { useEffect, useRef } from 'react';

export function Empty({ title, children }) {
  return (
    <div className="empty panel">
      <PackageOpen size={42} />
      <h2>{title}</h2>
      {children || (
        <a href="#/catalog" className="button">
          Перейти в каталог <ArrowRight />
        </a>
      )}
    </div>
  );
}
export function Image({ product: p, large = false }) {
  const path = './images/' + p.id;
  return (
    <img
      alt={p.alt}
      width="512"
      height="512"
      loading={large ? 'eager' : 'lazy'}
      src={path + '-512.webp'}
      srcSet={path + '-320.webp 320w, ' + path + '-512.webp 512w'}
      sizes={large ? '(max-width:760px) 94vw, 512px' : '(max-width:700px) 46vw, 300px'}
    />
  );
}
export function Price({ product: p }) {
  return (
    <div className="prices">
      <strong>{money(p.price)}</strong>
      <del>{money(p.oldPrice)}</del>
    </div>
  );
}
export function Favorite({ product: p }) {
  const { state, dispatch, notify } = useShop();
  const active = state.favorites.includes(p.id);
  const label = active ? 'Удалить из избранного' : 'В избранное';
  return (
    <button
      className="icon favorite"
      title={label}
      aria-label={label + ' — ' + p.name}
      aria-pressed={active}
      onClick={() => {
        dispatch({ type: 'favorite', id: p.id });
        notify(active ? 'Удалено из избранного' : 'Добавлено в избранное');
      }}
    >
      <Heart fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}
export function Add({ product: p }) {
  const { cart, dispatch, notify } = useShop();
  const n = cart.find((x) => x.id === p.id)?.quantity || 0;
  return (
    <button
      className={'button ' + (n ? 'soft' : '')}
      disabled={!p.available || n === 20}
      onClick={() => {
        dispatch({ type: 'add', id: p.id });
        notify(p.name + ' добавлен в корзину');
      }}
    >
      {p.available ? (
        <>
          {n ? <Check /> : <ShoppingCart />}
          {n ? 'В корзине · ' + n : 'В корзину'}
        </>
      ) : (
        'Нет в наличии'
      )}
    </button>
  );
}
export function Reveal({ children }) {
  const ref = useRef();
  useEffect(() => {
    if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        el.animate(
          [
            { opacity: 0, transform: 'translateY(14px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 380, easing: 'ease-out' },
        );
        observer.disconnect();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="reveal" ref={ref}>
      {children}
    </div>
  );
}
export function Grid({ items }) {
  return (
    <div className="grid">
      {items.map((p) => (
        <Reveal key={p.id}>
          <article className="card">
            <a className="product-link" href={'#/product/' + p.id}>
              <div className="photo">
                <Image product={p} />
                <span className="sale">−{Math.round(100 * (1 - p.price / p.oldPrice))}%</span>
              </div>
              <div className="info">
                <small className={'condition ' + (p.condition === 'Отличное' ? 'great' : '')}>
                  {p.condition} состояние
                </small>
                <h3>{p.name}</h3>
                <p>{p.specification}</p>
                <Price product={p} />
              </div>
            </a>
            <Favorite product={p} />
            <Add product={p} />
          </article>
        </Reveal>
      ))}
    </div>
  );
}
export function Totals({ totals: t, checkout = false }) {
  return (
    <div className="totals">
      <p>
        Без скидок <span>{money(t.original)}</span>
      </p>
      <p>
        Скидка магазина <span className="saving">−{money(t.original - t.subtotal)}</span>
      </p>
      {t.discount > 0 && (
        <p>
          Промокод {t.promo} <span className="saving">−{money(t.discount)}</span>
        </p>
      )}
      {checkout && (
        <p>
          Получение <span>{t.shipping ? money(t.shipping) : 'Бесплатно'}</span>
        </p>
      )}
      <p className="total">
        Итого <strong>{money(t.total)}</strong>
      </p>
    </div>
  );
}
