import { useState } from 'react';
import { ArrowLeft, ChevronDown, Search, SlidersHorizontal } from 'lucide-react';
import { products } from '../data';
import { filterProducts } from '../utils';
import { useShop } from '../store';
import { Grid, Empty, Image, Add, Favorite, Price } from '../ui';
const defaults = { category: '', condition: '', stock: false, maxPrice: '', query: '', sort: '' };
const categories = [...new Set(products.map((p) => p.category))];

export function Catalog({ favorites = false, filters, setFilters }) {
  const { state } = useShop();
  const [local, setLocal] = useState(defaults);
  const f = filters || local;
  const update = setFilters || setLocal;
  const [expanded, setExpanded] = useState(false);
  const filterCount = [f.category, f.condition, f.maxPrice, f.stock].filter(Boolean).length;
  const [query, setQuery] = useState(f.query);
  const list = favorites ? products.filter((p) => state.favorites.includes(p.id)) : products;
  const results = filterProducts(list, f);
  function change(e) {
    const { name, type, value, checked } = e.target;
    update({ ...f, [name]: type === 'checkbox' ? checked : value });
  }
  function reset() {
    update(defaults);
    setQuery('');
  }
  if (!list.length)
    return (
      <>
        <h1>Избранное</h1>
        <Empty title="В избранном пока пусто" />
      </>
    );
  return (
    <>
      <div className="between catalog-head">
        <h1>{favorites ? 'Избранное' : 'Каталог техники'}</h1>
        <form
          className="search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            update({ ...f, query: query.trim() });
          }}
        >
          <Search />
          <input
            aria-label="Поиск по каталогу"
            type="search"
            placeholder="Модель или характеристика"
            value={query}
            maxLength={100}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value) update({ ...f, query: '' });
            }}
          />
          <button className="button">Найти</button>
        </form>
      </div>
      <div className="catalog">
        <aside className="panel filters" data-expanded={expanded}>
          <div className="between">
            <h2>
              <SlidersHorizontal /> Фильтры
            </h2>
            <button
              className="filter-toggle"
              aria-expanded={expanded}
              aria-controls="filter-fields"
              onClick={() => setExpanded(!expanded)}
            >
              <SlidersHorizontal /> Фильтры {filterCount > 0 && <span>({filterCount})</span>}
              <ChevronDown />
            </button>
            <button className="link" onClick={reset}>
              Сбросить
            </button>
          </div>
          <div className="filter-fields" id="filter-fields">
            <label>
              Категория
              <select name="category" value={f.category} onChange={change}>
                <option value="">Все категории</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Состояние
              <select name="condition" value={f.condition} onChange={change}>
                <option value="">Любое</option>
                <option>Отличное</option>
                <option>Хорошее</option>
              </select>
            </label>
            <label>
              Цена до, ₽
              <input
                type="number"
                min="0"
                inputMode="numeric"
                name="maxPrice"
                placeholder="Без ограничения"
                value={f.maxPrice}
                onChange={change}
              />
            </label>
            <label className="check">
              <input type="checkbox" name="stock" checked={f.stock} onChange={change} />
              Только в наличии
            </label>
            <button
              className="button show-results"
              onClick={() => {
                setExpanded(false);
                document.querySelector('.filter-toggle')?.focus({ preventScroll: true });
                document.querySelector('.catalog')?.scrollIntoView({ block: 'start' });
              }}
            >
              Показать товары · {results.length}
            </button>
          </div>
        </aside>
        <section>
          <div className="between toolbar">
            <span role="status">
              Найдено товаров · {results.length}
              {f.query ? ' по запросу «' + f.query + '»' : ''}
            </span>
            <select name="sort" aria-label="Сортировка" value={f.sort} onChange={change}>
              <option value="">По умолчанию</option>
              <option value="asc">Сначала дешевле</option>
              <option value="desc">Сначала дороже</option>
              <option value="name">По названию</option>
            </select>
          </div>
          {results.length ? (
            <Grid items={results} />
          ) : (
            <Empty title="Ничего не найдено">
              <button className="button" onClick={reset}>
                Сбросить фильтры
              </button>
            </Empty>
          )}
        </section>
      </div>
    </>
  );
}
export function Product({ product: p }) {
  return (
    <>
      <a className="link back" href="#/catalog">
        <ArrowLeft /> В каталог
      </a>
      <div className="split detail">
        <div className="photo">
          <Image product={p} large />
          <Favorite product={p} />
        </div>
        <div className="stack">
          <span className="link">{p.category}</span>
          <h1>{p.name}</h1>
          <p>{p.description}</p>
          <table aria-label="Характеристики и состояние">
            <tbody>
              <tr>
                <th scope="row">Конфигурация</th>
                <td>{p.specification}</td>
              </tr>
              <tr>
                <th scope="row">Состояние</th>
                <td>{p.condition}</td>
              </tr>
              <tr>
                <th scope="row">Наличие</th>
                <td>{p.available ? 'В наличии' : 'Нет в наличии'}</td>
              </tr>
            </tbody>
          </table>
          <Price product={p} />
          <div className="actions">
            <Add product={p} />
            {p.available && (
              <a className="button soft" href={'#/checkout?buy=' + p.id}>
                Купить сейчас
              </a>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
