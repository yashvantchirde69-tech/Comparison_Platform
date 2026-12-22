import React, { useEffect, useMemo, useState } from 'react';
import { X, Heart, Scale, ExternalLink, Check, Minus, AlertCircle, BookOpen } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { getCategoryBySlug } from '../data/categories';
import { getCategoryDisclaimer } from '../data/disclaimers';
import { EDITORIAL_ARTICLES } from '../data/editorialContent';
import { resolveProductImages } from '../data/productAssets';
import { formatINR, formatSpecValue } from '../lib/formatters';
import { sanitizeUrl } from '../lib/validation';
import { ProductVisual } from './ProductVisual';
import { BrandMark } from './BrandMark';
import { PriceIntelligencePanel } from './PriceIntelligencePanel';

export const ItemDetailModal: React.FC = () => {
  const {
    selectedItem,
    catalogItems,
    openItemDetail,
    compareIds,
    toggleCompare,
    favourites,
    toggleFavourite,
    navigate,
  } = usePlatform();
  const [activeImage, setActiveImage] = useState<string>('');

  useEffect(() => {
    if (selectedItem) {
      const { primary } = resolveProductImages(selectedItem);
      setActiveImage(primary);
    }
  }, [selectedItem]);

  useEffect(() => {
    if (!selectedItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') openItemDetail(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedItem, openItemDetail]);

  const similarItems = useMemo(() => {
    if (!selectedItem) return [];
    return catalogItems
      .filter((i) => i.categorySlug === selectedItem.categorySlug && i.id !== selectedItem.id)
      .sort(
        (a, b) =>
          Math.abs(a.priceInr - selectedItem.priceInr) -
          Math.abs(b.priceInr - selectedItem.priceInr)
      )
      .slice(0, 3);
  }, [selectedItem, catalogItems]);

  const matchingGuide = useMemo(() => {
    if (!selectedItem) return null;
    return EDITORIAL_ARTICLES.find((a) => a.categorySlug === selectedItem.categorySlug) ?? null;
  }, [selectedItem]);

  if (!selectedItem) return null;

  const category = getCategoryBySlug(selectedItem.categorySlug);
  const { gallery } = resolveProductImages(selectedItem);
  const inCompare = compareIds.includes(selectedItem.id);
  const isFav = favourites.some((f) => f.itemId === selectedItem.id);
  const extUrl = sanitizeUrl(selectedItem.externalUrl);
  const srcUrl = sanitizeUrl(selectedItem.sourceUrl);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={selectedItem.title}
      onClick={() => openItemDetail(null)}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-2xl animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white dark:bg-slate-900 border-b border-[#E2E8F0] dark:border-slate-800 px-6 py-4 flex items-start justify-between gap-4 z-10">
          <div className="flex items-center gap-3">
            <BrandMark name={selectedItem.brandOrProvider} size="md" />
            <div>
              <p className="text-xs text-[#64748B] dark:text-slate-400 font-medium">
                {category.name} · {selectedItem.brandOrProvider}
                {selectedItem.isDemo ? ' · Demo Data' : ''}
              </p>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-white mt-0.5">{selectedItem.title}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openItemDetail(null)}
            aria-label="Close product details"
            className="p-1.5 rounded-lg text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5 space-y-2.5">
              <ProductVisual item={selectedItem} imageOverride={activeImage} className="h-52" zoomOnHover={false} />
              {gallery.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {gallery
                    .map((url) => sanitizeUrl(url))
                    .filter(Boolean)
                    .map((imgUrl, idx) => (
                      <button
                        key={imgUrl}
                        type="button"
                        onClick={() => setActiveImage(imgUrl)}
                        aria-label={`View gallery image ${idx + 1}`}
                        className={`h-14 w-16 rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                          activeImage === imgUrl
                            ? 'border-[#2563EB] shadow-xs'
                            : 'border-[#E2E8F0] dark:border-slate-700 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt={`${selectedItem.title} view ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                </div>
              )}
            </div>

            <div className="md:col-span-7 space-y-4">
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] dark:text-white">
                  {formatINR(selectedItem.priceInr, selectedItem.priceUnit)}
                </p>
                {selectedItem.billingPeriod && (
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">{selectedItem.billingPeriod}</p>
                )}
              </div>
              <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">{selectedItem.summary}</p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => toggleCompare(selectedItem.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold mp-btn-press cursor-pointer ${
                    inCompare
                      ? 'bg-[#DBEAFE] dark:bg-blue-950 text-[#2563EB] dark:text-blue-300'
                      : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-xs'
                  }`}
                >
                  <Scale className={`h-4 w-4 ${inCompare ? 'animate-bookmark-pop' : ''}`} />
                  <span>{inCompare ? 'Added to Compare' : 'Add to Compare'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void toggleFavourite(selectedItem)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border mp-btn-press cursor-pointer ${
                    isFav
                      ? 'border-[#FECACA] dark:border-red-900 bg-[#FEF2F2] dark:bg-red-950/50 text-[#DC2626] dark:text-red-400'
                      : 'border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F172A] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-700'
                  }`}
                >
                  <Heart key={isFav ? 'modal-fav-on' : 'modal-fav-off'} className={`h-4 w-4 ${isFav ? 'fill-current animate-heart-pop' : ''}`} />
                  <span>{isFav ? 'Favourited' : 'Favourite'}</span>
                </button>
                {extUrl && (
                  <a
                    href={extUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
                  >
                    <span>Official Site</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {(() => {
            const unified = getCategoryDisclaimer(selectedItem.categorySlug);
            if (!selectedItem.isDemo && !selectedItem.disclaimer) return null;
            return (
              <div
                className={`flex items-start gap-2.5 p-3.5 rounded-lg text-xs leading-relaxed border ${
                  unified.kind === 'insurance'
                    ? 'bg-[#FFFBEB] dark:bg-amber-950/35 border-[#FDE68A] dark:border-amber-900/60 text-[#92400E] dark:text-amber-200'
                    : 'bg-[#F1F5F9] dark:bg-slate-800/70 border-[#CBD5E1] dark:border-slate-700 text-[#334155] dark:text-slate-300'
                }`}
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>{unified.body}</p>
              </div>
            );
          })()}

          {/* Specifications */}
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white mb-3">Specifications</h3>
            <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {category.specFields.map((field) => {
                const value = selectedItem.specs[field.key];
                return (
                  <div key={field.key} className="grid grid-cols-12 px-4 py-2.5 text-sm bg-white dark:bg-slate-900">
                    <div className="col-span-5 text-[#64748B] dark:text-slate-400 font-medium">{field.label}</div>
                    <div className="col-span-7 text-[#0F172A] dark:text-slate-100 font-mono tabular-nums text-[13px]">
                      {formatSpecValue(value)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pros & Cons */}
          {(selectedItem.pros.length > 0 || selectedItem.cons.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-[#16A34A] dark:text-emerald-400 mb-2">Pros</h3>
                <ul className="space-y-1.5 text-sm text-[#334155] dark:text-slate-300">
                  {selectedItem.pros.map((pro, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-[#16A34A] dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{pro}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#D97706] dark:text-amber-400 mb-2">Considerations</h3>
                <ul className="space-y-1.5 text-sm text-[#334155] dark:text-slate-300">
                  {selectedItem.cons.map((con, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Minus className="h-4 w-4 text-[#D97706] dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>{con}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Price Intelligence & Target-Price Watchlist */}
          <PriceIntelligencePanel key={selectedItem.id} item={selectedItem} />

          {/* Similar Products & Alternatives */}
          {similarItems.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    Similar {category.shortName} &amp; Alternatives
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Sorted by closest reference INR price in the same category.
                  </p>
                </div>
                {matchingGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      openItemDetail(null);
                      navigate('guides');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Buying Guide</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {similarItems.map((alt) => (
                  <div
                    key={alt.id}
                    className="bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-lg p-3 flex flex-col justify-between gap-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => openItemDetail(alt)}
                      className="text-left space-y-2 cursor-pointer group"
                    >
                      <div className="h-20 rounded-md overflow-hidden">
                        <ProductVisual item={alt} className="h-full" showBrandBadge={false} compact />
                      </div>
                      <div>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                          {alt.brandOrProvider}
                        </p>
                        <p className="text-xs font-semibold text-[#0F172A] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-blue-400 truncate">
                          {alt.title}
                        </p>
                        <p className="text-xs font-mono font-bold text-[#0F172A] dark:text-slate-100 tabular-nums mt-0.5">
                          {formatINR(alt.priceInr, alt.priceUnit)}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        openItemDetail(null);
                        navigate('compare', {
                          category: selectedItem.categorySlug,
                          compareIds: [selectedItem.id, alt.id],
                        });
                      }}
                      className="inline-flex items-center justify-center gap-1 w-full py-1.5 rounded-md text-[11px] font-semibold bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-600 text-[#1D4ED8] dark:text-blue-300 hover:border-[#2563EB] cursor-pointer"
                    >
                      <Scale className="h-3 w-3" />
                      <span>Compare side by side</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Source metadata */}
          <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 text-xs text-[#64748B] dark:text-slate-400 flex flex-wrap gap-x-5 gap-y-1">
            <span>Status: {selectedItem.verificationStatus === 'verified' ? 'Verified' : selectedItem.verificationStatus === 'pending' ? 'Pending verification' : 'Demo Data'}</span>
            {selectedItem.sourceName && (
              <span>
                Source:{' '}
                {srcUrl ? (
                  <a href={srcUrl} target="_blank" rel="noopener noreferrer" className="text-[#2563EB] dark:text-blue-400 hover:underline">
                    {selectedItem.sourceName}
                  </a>
                ) : (
                  selectedItem.sourceName
                )}
              </span>
            )}
            {selectedItem.lastVerifiedDate && <span>Last updated: {selectedItem.lastVerifiedDate}</span>}
            {selectedItem.applicableLocation && <span>Location: {selectedItem.applicableLocation}</span>}
            <button
              type="button"
              onClick={() => {
                openItemDetail(null);
                navigate('compare', { category: selectedItem.categorySlug, compareIds: [selectedItem.id] });
              }}
              className="text-[#2563EB] dark:text-blue-400 font-medium hover:underline cursor-pointer"
            >
              Open in {category.shortName} Comparison
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
