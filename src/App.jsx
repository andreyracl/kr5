import { useEffect, useState, useRef, useLayoutEffect } from 'react';
import {
  Sun,
  Moon,
  Heart,
  UserRound,
  MapPin,
  Mail,
  Clock3,
  ShoppingCart,
  ArrowUp,
  ArrowRight,
  ArrowUpRight,
  Store,
  Truck,
  ScanLine,
  ChevronRight,
} from 'lucide-react';
import { useShop } from './store';
import { products, findProduct } from './data';
import { Grid, Reveal, Empty } from './ui';
import { Catalog, Product } from './pages/Catalog';
import Cart from './pages/Cart';
import { Checkout, Profile, Orders } from './pages/CommercePages';

const links = { '/': 'Главная', '/catalog': 'Каталог', '/about': 'О нас', '/contacts': 'Контакты' };
const titles = {
  ...links,
  '/favorites': 'Избранное',
  '/cart': 'Корзина',
  '/profile': 'Личный кабинет',
  '/orders': 'История заказов',
  '/checkout': 'Оформление заказа',
};
const email = 'restok@shop.ru';
const address = 'Москва, просп. Вернадского, 113';
const mapPoint = encodeURIComponent('Москва, проспект Вернадского, 113');

function Brand() {
  return (
    <a className="brand" href="#/">
      <img src="./mark.svg" alt="" width="34" height="34" />
      Ресток
    </a>
  );
}
function Theme() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark');
  const { notify } = useShop();
  const label = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
  function toggle() {
    const theme = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    try {
      localStorage.setItem('restok:theme', theme);
    } catch {
      notify('Не удалось сохранить тему в браузере');
    }
  }
  return (
    <button className="icon" title={label} aria-label={label} onClick={toggle}>
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
function Header({ path }) {
  const { state, cart } = useShop();
  const header = useRef(null);
  useLayoutEffect(() => {
    const updateHeight = () => {
      document.documentElement.style.setProperty('--header-height', header.current.offsetHeight + 'px');
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(header.current);
    return () => observer.disconnect();
  }, []);
  const count = cart.reduce((s, p) => s + p.quantity, 0);
  return (
    <header ref={header}>
      <div className="strip">
        <div className="wrap">
          <a href="#/contacts">
            <MapPin />
            м. Юго-Западная<span>{address}</span>
          </a>
          <span>
            <Clock3 />
            Ежедневно с 10:00 до 20:00
          </span>
        </div>
      </div>
      <div className="mast wrap">
        <Brand />
        <nav>
          {Object.entries(links).map(([url, name]) => (
            <a key={url} href={'#' + url} aria-current={path === url ? 'page' : undefined}>
              {name}
            </a>
          ))}
        </nav>
        <div className="tools">
          <Theme />
          <a className="icon" href="#/favorites" aria-label="Избранное" title="Избранное">
            <Heart />
            {state.favorites.length > 0 && <b>{state.favorites.length}</b>}
          </a>
          <a className="icon" href="#/profile" aria-label="Личный кабинет" title="Личный кабинет">
            <UserRound />
          </a>
          <a className="basket" href="#/cart" aria-label={'Корзина, товаров ' + count}>
            <ShoppingCart />
            <span>Корзина</span>
            {count > 0 && <b>{count}</b>}
          </a>
        </div>
      </div>
    </header>
  );
}
function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Brand />
            <p>Магазин б/у техники в Москве</p>
          </div>
          <div>
            <h3>Покупателям</h3>
            <a href="#/">Главная</a>
            <a href="#/catalog">Каталог</a>
            <a href="#/about">О нас</a>
          </div>
          <div className="footer-contacts">
            <h3>Связаться</h3>
            <a href="#/contacts">
              <MapPin aria-hidden="true" />
              <span>{address}</span>
            </a>
            <p>
              <Clock3 aria-hidden="true" />
              <span>Ежедневно с 10:00 до 20:00</span>
            </p>
            <a href={'mailto:' + email}>
              <Mail aria-hidden="true" />
              <span>{email}</span>
            </a>
          </div>
        </div>
        <div className="bottom">
          <span>© 2026 Ресток</span>
        </div>
      </div>
    </footer>
  );
}
function BackToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 120);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  function goUp() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector('header .brand')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
  }
  return visible ? (
    <button className="back-top" aria-label="Наверх" title="Наверх" onClick={goUp}>
      <ArrowUp aria-hidden="true" />
    </button>
  ) : null;
}

function Picture({ about = false }) {
  const name = about ? 'workbench' : 'store';
  return (
    <img
      className="cover"
      width="1200"
      height="800"
      src={'./images/' + name + '-800.webp'}
      srcSet={[480, 800, 1200].map((w) => './images/' + name + '-' + w + '.webp ' + w + 'w').join(', ')}
      sizes="(max-width:760px) 100vw, 65vw"
      fetchPriority="high"
      alt={
        about
          ? 'Мастер осматривает смартфон за рабочим столом'
          : 'Ноутбук, смартфон и наушники в московском магазине'
      }
    />
  );
}
function Home() {
  return (
    <>
      <section className="hero">
        <Picture />
        <div className="copy">
          <h1>
            Проверенная
            <br />
            техника <em>с пробегом</em>
          </h1>
          <p>Смартфоны, ноутбуки и гаджеты с описанием состояния и комплектации.</p>
          <div className="actions">
            <a className="button" href="#/catalog">
              Смотреть каталог <ArrowRight />
            </a>
            <a className="more" href="#/about">
              Как мы проверяем <ChevronRight />
            </a>
          </div>
        </div>
      </section>
      <div className="benefits">
        <div>
          <ScanLine />
          <div>
            <strong>Диагностика</strong>
            <p>Проверяем каждое устройство</p>
          </div>
        </div>
        <div>
          <Store />
          <div>
            <strong>Самовывоз в Москве</strong>
            <p>У метро «Юго-Западная»</p>
          </div>
        </div>
        <div>
          <Truck />
          <div>
            <strong>Доставка курьером</strong>
            <p>Бесплатно от 5 000 ₽</p>
          </div>
        </div>
      </div>
      <section>
        <div className="between featured">
          <h2>Выбор Рестока</h2>
          <a className="link" href="#/catalog">
            Весь каталог <ArrowRight />
          </a>
        </div>
        <Grid items={['iphone-13', 'macbook-air', 'sony-xm4', 'apple-watch'].map(findProduct)} />
      </section>
    </>
  );
}
function About() {
  return (
    <>
      <h1>О нас</h1>
      <div className="split">
        <div className="stack">
          <h2>«Ресток» у метро «Юго-Западная»</h2>
          <p>
            В нашем магазине можно сравнить подержанные устройства, осмотреть корпус и проверить работу
            техники перед покупкой.
          </p>
          <p>
            В каталоге {products.length} моделей в шести категориях. В карточке каждой модели указаны
            характеристики, состояние и цена с учётом скидки.
          </p>
          <div className="actions">
            <a className="button" href="#/catalog">
              Смотреть каталог
            </a>
            <a className="link" href="#/contacts">
              Как нас найти <ArrowRight />
            </a>
          </div>
        </div>
        <Picture about />
      </div>
      <Reveal>
        <h2 className="featured">Как мы проверяем технику</h2>
        <div className="steps">
          {[
            'Осматриваем корпус и разъёмы, сверяем комплект.',
            'Тестируем экран, кнопки, звук, камеру и беспроводное подключение.',
            'Указываем следы использования и результаты проверки в карточке.',
          ].map((s, i) => (
            <div className="panel" key={s}>
              <h3>0{i + 1}</h3>
              <p>{s}</p>
            </div>
          ))}
        </div>
      </Reveal>
    </>
  );
}
function Contacts() {
  return (
    <>
      <h1>Контакты</h1>
      <div className="split">
        <div className="stack">
          <h2>{address}</h2>
          <p>м. Юго-Западная · Ежедневно с 10:00 до 20:00</p>
          <a className="link" href={'mailto:' + email}>
            {email}
          </a>
          <p>
            Заберите заказ в магазине или выберите доставку курьером по Москве. При получении можно
            заплатить картой, через СБП или наличными.
          </p>
          <a
            className="button"
            href={'https://yandex.ru/maps/?text=' + mapPoint}
            target="_blank"
            rel="noreferrer"
          >
            Открыть в Яндекс Картах <ArrowUpRight />
          </a>
        </div>
        <iframe
          title={'Карта проезда, ' + address}
          src={'https://yandex.ru/map-widget/v1/?mode=search&text=' + mapPoint + '&z=16'}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </div>
    </>
  );
}
function currentRoute() {
  return location.hash.slice(1) || '/';
}
export default function App() {
  const [route, setRoute] = useState(currentRoute);
  const [path, query] = route.split('?');
  const [filters, setFilters] = useState(null);
  const main = useRef(null);
  const product = path.startsWith('/product/') ? findProduct(path.slice(9)) : null;
  useEffect(() => {
    function navigate() {
      setRoute(currentRoute());
      main.current?.focus({ preventScroll: true });
    }
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  useEffect(() => {
    document.title = (product?.name || titles[path] || 'Страница не найдена') + ' — Ресток';
    window.scrollTo(0, 0);
  }, [route]);
  const pages = {
    '/': <Home />,
    '/catalog': <Catalog filters={filters} setFilters={setFilters} />,
    '/favorites': <Catalog key="favorites" favorites />,
    '/cart': <Cart />,
    '/checkout': <Checkout buy={new URLSearchParams(query).get('buy')} />,
    '/orders': <Orders selectedId={new URLSearchParams(query).get('id')} />,
    '/profile': <Profile />,
    '/about': <About />,
    '/contacts': <Contacts />,
  };
  return (
    <>
      <button className="skip" onClick={() => main.current.focus()}>
        К содержанию
      </button>
      <Header path={path} />
      <main className="wrap" tabIndex="-1" ref={main} key={route}>
        {product ? <Product product={product} /> : pages[path] || <Empty title="Страница не найдена" />}
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
