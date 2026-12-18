import { Link } from 'react-router-dom';
import { ArrowRight, Heart, History, Clock, Trash2, Leaf, Flame } from 'lucide-react';
import RecipeImage from './RecipeImage';

export default function RecipeCollection({ items, loading, error, onOpen, onRemove, onClear, clearing }) {
  const saved = Boolean(onRemove);
  const Icon = saved ? Heart : History;
  return (
    <>
      <div className="flex items-center justify-between gap-5 flex-wrap mb-8">
        <div>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold tracking-tight">{saved ? 'Wishlist' : 'Cooking history'}</h1>
          <p className="mt-2 text-[#5b7064]">{saved ? 'Recipes you saved for another day.' : 'Pick up where you left off with recently viewed recipes.'}</p>
        </div>
        {!saved && items.length > 0 && (
          <button className="pill danger" onClick={onClear} disabled={clearing}><Trash2 size={16} /> {clearing ? 'Clearing...' : 'Clear history'}</button>
        )}
      </div>
      {error && <p role="alert" className="rounded-2xl p-4 mb-5 text-red-800 bg-red-50">{error}</p>}
      {loading ? <p role="status" className="panel p-8">Loading recipes...</p> : !items.length && !error ? (
        <div className="panel text-center p-10 sm:py-20">
          <span className="inline-flex rounded-full bg-[#f5efe6] p-5 text-[#c46b31]"><Icon size={32} /></span>
          <h2 className="font-editorial text-2xl mt-5 mb-2">{saved ? 'No saved recipes yet' : 'No recent recipes'}</h2>
          <p className="text-[#5b7064] mb-6">{saved ? 'Tap the heart on a recipe to save it here.' : 'Recipes you open will appear here.'}</p>
          <Link className="pill primary" to="/dashboard">Find recipes <ArrowRight size={16} /></Link>
        </div>
      ) : (
        <div className={saved ? 'grid gap-6 sm:grid-cols-2 xl:grid-cols-3' : 'grid gap-4'}>
          {items.map((item, index) => {
            const name = saved ? item.name : item.recipe_name;
            return (
              <article key={item.id ?? index} className="panel overflow-hidden relative">
                <button type="button" onClick={() => onOpen(item)}
                  className={'group w-full text-left flex ' + (saved ? 'flex-col' : 'items-center gap-4 p-3 sm:gap-6')}>
                  <div className={saved ? 'h-52 w-full overflow-hidden bg-[#f5efe6]' : 'size-20 shrink-0 sm:w-40 sm:h-28 rounded-2xl overflow-hidden bg-[#f5efe6]'}>
                    <RecipeImage name={name} imageUrl={item.image_url} imageFallbackUrl={item.image_fallback_url}
                      alt="" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  </div>
                  <div className={saved ? 'p-5 w-full' : 'flex-1 min-w-0 py-2'}>
                    <h2 className="font-editorial text-xl sm:text-2xl font-semibold leading-tight break-words">{name}</h2>
                    <div className="flex flex-wrap gap-3 mt-3 text-xs font-semibold text-[#5b7064] items-center">
                      {item.is_veg != null && <span className="inline-flex gap-1 items-center rounded-full bg-[#f5f4ed] px-2.5 py-1">
                        {item.is_veg ? <Leaf size={14} /> : <Flame size={14} />} {item.is_veg ? 'Veg' : 'Non-Veg'}
                      </span>}
                      {!!item.cooking_time_minutes && <span className="flex gap-1 items-center"><Clock size={14} /> {item.cooking_time_minutes} min</span>}
                    </div>
                    {saved && <span className="mt-5 flex items-center gap-2 text-sm font-semibold">View recipe <ArrowRight size={16} /></span>}
                  </div>
                  {!saved && <ArrowRight className="shrink-0 sm:mr-4" size={20} />}
                </button>
                {saved && <button aria-label={'Remove ' + name + ' from wishlist'} onClick={event => onRemove(event, item)}
                  className="absolute top-4 right-4 rounded-full p-3 bg-white text-[#cc6830] shadow-md hover:bg-orange-50"><Heart size={19} fill="currentColor" /></button>}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
