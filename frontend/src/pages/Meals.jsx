import { useState, useEffect, useCallback } from 'react';
import { Search, SlidersHorizontal, Flame, Sprout, Bike, WheatOff, X, ChevronLeft, ChevronRight, SearchX } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CategoryIcon } from '../components/shared/MealIcon';
import api from '../services/api';
import MealCard from '../components/shared/MealCard';
import LoadingSpinner from '../components/shared/LoadingSpinner';

const SKELETON = Array(9).fill(0);

export default function Meals() {
  const [meals, setMeals] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [vegan, setVegan] = useState(false);
  const [glutenFree, setGlutenFree] = useState(false);
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    api.get('/meals/categories').then(({ data }) => setCategories(data.data.categories || []));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 9 });
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (selectedCategory) params.set('category', selectedCategory);
    if (vegan) params.set('vegan', 'true');
    if (glutenFree) params.set('glutenFree', 'true');
    if (sort) params.set('sort', sort);
    api.get(`/meals?${params}`)
      .then(({ data }) => {
        setMeals(data.data.meals || []);
        setTotalPages(data.data.pages || 1);
        setTotalCount(data.data.total || 0);
      })
      .finally(() => setLoading(false));
  }, [debouncedSearch, selectedCategory, vegan, glutenFree, sort, page]);

  const resetFilters = () => {
    setSearch(''); setSelectedCategory(''); setVegan(false); setGlutenFree(false); setSort(''); setPage(1);
  };

  const hasFilters = search || selectedCategory || vegan || glutenFree || sort;

  return (
    <div className="min-h-screen pb-20 text-ink">
      <div className="max-w-6xl mx-auto px-6 md:px-8 pt-28">
        {/* Page header panel */}
        <div className="panel-hero rounded-[2rem] px-7 md:px-10 py-9 md:py-10 mb-7 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="section-tag">Our Menu</p>
            <h1 className="text-3xl md:text-[2.6rem] font-bold tracking-tight leading-tight mb-2">Explore our meals</h1>
            <p className="text-slate-400 text-[15px]">
              {totalCount > 0 ? `${totalCount} chef-crafted Indian meals, cooked fresh every day.` : 'Chef-crafted Indian meals, cooked fresh every day.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {[[Flame, 'Under 550 kcal'], [Sprout, 'Vegan options'], [Bike, 'Free delivery']].map(([Icon, l]) => (
              <div key={l} className="flex items-center gap-2 text-slate-300 whitespace-nowrap"><span className="w-9 h-9 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center"><Icon size={16} /></span>{l}</div>
            ))}
          </div>
        </div>
        {/* Category pills */}
        <div className="flex items-center gap-2.5 flex-wrap mb-3.5">
          {[{ _id: '', name: 'All', slug: 'all' }, ...categories].map((c) => {
            const active = selectedCategory === c._id;
            return (
              <button key={c._id || 'all'} onClick={() => { setSelectedCategory(c._id); setPage(1); }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium border transition-all duration-300 ${
                  active ? 'bg-brand-500 border-brand-500 text-white shadow-[0_6px_16px_-6px_rgba(34,197,94,0.8)]' : 'border-[var(--border-card)] text-slate-400 hover:border-brand-500/60 hover:text-ink'
                }`}>
                <CategoryIcon slug={c.slug} size={14} /> {c.name}
              </button>
            );
          })}
        </div>

        {/* Search + filter bar */}
        <div className="flex gap-3 mb-4 flex-col sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search meals by name" className="input-dark !rounded-full !py-3 pl-11" />
          </div>
          <button onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-medium transition-all border ${
              showFilters || hasFilters ? 'border-brand-500 text-brand-400 bg-brand-500/10' : 'border-[var(--border-card)] text-slate-400 hover:border-brand-500/60 hover:text-ink'
            }`}>
            <SlidersHorizontal size={15} /> Filters
            {hasFilters && <span className="w-2 h-2 bg-brand-500 rounded-full" aria-label="Filters active" />}
          </button>
        </div>

        {/* Expanded filters */}
        <AnimatePresence initial={false}>
        {showFilters && (
          <motion.div key="filters" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
          <div className="card-glass rounded-3xl p-5 mb-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">Category</label>
              <select value={selectedCategory} onChange={e => { setSelectedCategory(e.target.value); setPage(1); }}
                className="input-dark text-sm">
                <option value="">All categories</option>
                {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">Sort by</label>
              <select value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}
                className="input-dark text-sm">
                <option value="">Default</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="rating_desc">Highest rated</option>
                <option value="newest">Newest</option>
              </select>
            </div>
            <div className="flex flex-col gap-2 justify-end">
              <label className="flex items-center gap-2 text-sm text-slate-400 cursor-pointer">
                <input type="checkbox" checked={vegan} onChange={e => { setVegan(e.target.checked); setPage(1); }}
                  className="rounded border-ink/20 bg-ink/5 text-brand-500 focus:ring-brand-500" />
                <Sprout size={14} className="text-brand-400" /> Vegan only
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-400 cursor-pointer">
                <input type="checkbox" checked={glutenFree} onChange={e => { setGlutenFree(e.target.checked); setPage(1); }}
                  className="rounded border-ink/20 bg-ink/5 text-brand-500 focus:ring-brand-500" />
                <WheatOff size={14} className="text-brand-400" /> Gluten-free
              </label>
            </div>
            <div className="flex items-end">
              {hasFilters && (
                <button onClick={resetFilters} className="text-sm text-slate-500 hover:text-red-400 transition-colors w-full text-left inline-flex items-center gap-1.5">
                  <X size={14} /> Clear all filters
                </button>
              )}
            </div>
          </div>
          </motion.div>
        )}
        </AnimatePresence>

        {/* Active filter chips */}
        {hasFilters && (
          <div className="flex flex-wrap gap-2 mb-5">
            {search && <span className="text-xs bg-brand-500/12 text-brand-400 px-3 py-1 rounded-full">Search: {search}</span>}
            {vegan && <span className="text-xs bg-brand-500/12 text-brand-400 px-3 py-1 rounded-full inline-flex items-center gap-1"><Sprout size={12} /> Vegan</span>}
            {glutenFree && <span className="text-xs bg-brand-500/12 text-brand-400 px-3 py-1 rounded-full inline-flex items-center gap-1"><WheatOff size={12} /> Gluten-free</span>}
            {sort && <span className="text-xs bg-brand-500/12 text-brand-400 px-3 py-1 rounded-full">Sorted by {sort === 'price_asc' ? 'price, low to high' : sort === 'price_desc' ? 'price, high to low' : sort === 'rating_desc' ? 'rating' : 'newest'}</span>}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SKELETON.map((_, i) => (
              <div key={i} className="card-glass rounded-[1.75rem] p-2.5 overflow-hidden animate-pulse">
                <div className="h-48 rounded-[1.35rem] bg-ink/5" />
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-ink/5 rounded-lg w-3/4" />
                  <div className="h-3 bg-ink/5 rounded-lg w-full" />
                  <div className="h-3 bg-ink/5 rounded-lg w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : meals.length === 0 ? (
          <div className="text-center py-24 text-slate-500">
            <div className="w-16 h-16 rounded-full bg-brand-500/12 text-brand-400 flex items-center justify-center mx-auto mb-4"><SearchX size={28} /></div>
            <p className="text-lg font-medium mb-2">No meals found</p>
            <p className="text-sm mb-6">Try adjusting your search or filters</p>
            <button onClick={resetFilters} className="btn-brand px-6 py-2.5 text-sm">Clear filters</button>
          </div>
        ) : (
          <motion.div key={`${page}-${selectedCategory}-${debouncedSearch}-${vegan}-${glutenFree}-${sort}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {meals.map((meal) => <MealCard key={meal._id} meal={meal} />)}
          </motion.div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-12">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="inline-flex items-center gap-1 px-4 h-10 card-glass rounded-full text-sm text-slate-400 hover:text-ink disabled:opacity-40 transition-all">
              <ChevronLeft size={16} /> Prev
            </button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setPage(p)}
                className={`w-10 h-10 rounded-full text-sm font-medium transition-all ${page === p ? 'bg-brand-500 text-white' : 'card-glass text-slate-400 hover:text-ink'}`}>
                {p}
              </button>
            ))}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="inline-flex items-center gap-1 px-4 h-10 card-glass rounded-full text-sm text-slate-400 hover:text-ink disabled:opacity-40 transition-all">
              Next <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
