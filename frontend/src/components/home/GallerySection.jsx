import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n';
import { GALLERY_ITEMS } from '../../data/galleryItems';
import Button from '../ui/Button';
import ScrollReveal from '../ui/ScrollReveal';
import useAnimatedPresence from '../../hooks/useAnimatedPresence';

const INITIAL_VISIBLE = 6;
const STEP = 6;
const SWIPE_THRESHOLD = 40;

export default function GallerySection() {
  const { t } = useLanguage();
  const [activeSeries, setActiveSeries] = useState('all');
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const touchStartRef = useRef(null);
  const closeBtnRef = useRef(null);
  const lastTriggerRef = useRef(null);

  const seriesCounts = useMemo(() => {
    const filigree = GALLERY_ITEMS.filter((item) => item.series === 'filigree').length;
    const urban = GALLERY_ITEMS.filter((item) => item.series === 'urban').length;
    return {
      all: GALLERY_ITEMS.length,
      filigree,
      urban,
    };
  }, []);

  const filteredItems = useMemo(() => {
    if (activeSeries === 'all') return GALLERY_ITEMS;
    return GALLERY_ITEMS.filter((item) => item.series === activeSeries);
  }, [activeSeries]);

  const totalItems = filteredItems.length;
  const shownCount = Math.min(visibleCount, totalItems);
  const visibleItems = useMemo(
    () => filteredItems.slice(0, shownCount),
    [filteredItems, shownCount]
  );

  const hasPagination = totalItems > INITIAL_VISIBLE;
  const canShowMore = shownCount < totalItems;
  const canShowLess = shownCount > INITIAL_VISIBLE;
  const progressPercent = totalItems > 0 ? Math.min(100, (shownCount / totalItems) * 100) : 0;

  const isLightboxOpen = lightboxIndex !== null && filteredItems[lightboxIndex] !== undefined;
  const activeItem = isLightboxOpen ? filteredItems[lightboxIndex] : null;
  const { shouldRender: shouldRenderLightbox, isVisible: isLightboxVisible } =
    useAnimatedPresence(isLightboxOpen, 260);
  const [renderedLightbox, setRenderedLightbox] = useState(null);

  useEffect(() => {
    if (activeItem) {
      setRenderedLightbox({
        item: activeItem,
        index: lightboxIndex,
        total: filteredItems.length,
      });
    } else if (!shouldRenderLightbox) {
      setRenderedLightbox(null);
    }
  }, [activeItem, lightboxIndex, filteredItems.length, shouldRenderLightbox]);

  const renderedItem = activeItem || renderedLightbox?.item || null;
  const renderedIndex = activeItem ? lightboxIndex : (renderedLightbox?.index ?? 0);
  const renderedTotal = activeItem
    ? filteredItems.length
    : (renderedLightbox?.total ?? filteredItems.length);

  const handleSelectSeries = (series) => {
    if (series === activeSeries) return;
    setActiveSeries(series);
    setVisibleCount(INITIAL_VISIBLE);
    setLightboxIndex(null);
  };

  const handleShowMore = () => {
    setVisibleCount((prev) => Math.min(prev + STEP, totalItems));
  };

  const handleShowLess = () => {
    setVisibleCount((prev) => Math.max(INITIAL_VISIBLE, prev - STEP));
  };

  const openLightbox = (index, triggerEl) => {
    lastTriggerRef.current = triggerEl || document.activeElement;
    setLightboxIndex(index);
  };

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    if (lastTriggerRef.current && typeof lastTriggerRef.current.focus === 'function') {
      requestAnimationFrame(() => {
        lastTriggerRef.current?.focus();
      });
    }
  }, []);

  const goToPrev = useCallback(() => {
    setLightboxIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return prev;
      return (prev - 1 + filteredItems.length) % filteredItems.length;
    });
  }, [filteredItems.length]);

  const goToNext = useCallback(() => {
    setLightboxIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return prev;
      return (prev + 1) % filteredItems.length;
    });
  }, [filteredItems.length]);

  // Body scroll lock while Lightbox is mounted (including exit transition)
  useEffect(() => {
    if (shouldRenderLightbox) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [shouldRenderLightbox]);

  // Move focus into Lightbox once mounted
  useEffect(() => {
    if (shouldRenderLightbox && isLightboxOpen) {
      closeBtnRef.current?.focus();
    }
  }, [shouldRenderLightbox, isLightboxOpen]);

  // Keyboard navigation inside Lightbox
  useEffect(() => {
    if (!isLightboxOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLightboxOpen, closeLightbox, goToPrev, goToNext]);

  const handleTouchStart = (e) => {
    const touch = e.touches?.[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches?.[0];
    if (!touch) return;
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(deltaX) >= SWIPE_THRESHOLD && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) {
        goToNext();
      } else {
        goToPrev();
      }
    }
  };

  const tabs = [
    { key: 'all', label: t('gallery.filters.all'), count: seriesCounts.all },
    { key: 'filigree', label: t('gallery.filters.filigree'), count: seriesCounts.filigree },
    { key: 'urban', label: t('gallery.filters.urban'), count: seriesCounts.urban },
  ];

  const activeCatalogLabel =
    renderedItem?.catalogTo?.startsWith('/producto/')
      ? t('gallery.lightbox.explore_piece')
      : t('gallery.lightbox.explore_catalog');

  return (
    <section
      id="lookbook-gallery"
      className="w-full bg-canvas py-20 lg:py-28 border-b border-[rgba(230,216,195,0.7)]"
    >
      <div className="max-w-layout mx-auto px-6 sm:px-12 lg:px-16">
        {/* Editorial Header */}
        <ScrollReveal direction="up" delay={40}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-10 lg:mb-14">
            <div className="max-w-2xl">
              <div className="inline-flex items-center space-x-2 mb-3">
                <span className="w-1.5 h-1.5 rounded-full bg-gold-accent" />
                <span className="label-caps text-text-secondary">
                  {t('gallery.overline')}
                </span>
              </div>
              <h2 className="headline-xl text-text-primary mb-3">
                {t('gallery.title')}
              </h2>
              <p className="body-md text-text-secondary font-light">
                {t('gallery.subtitle')}
              </p>
            </div>

            {/* Series Filter Tabs */}
            <div
              role="tablist"
              aria-label={t('gallery.filter_label')}
              className="flex flex-wrap items-center gap-2 sm:gap-2.5"
            >
              {tabs.map((tab) => {
                const isActive = activeSeries === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectSeries(tab.key)}
                    className={`px-4 py-2 rounded-btn font-sans text-xs uppercase tracking-wider transition-all duration-200 active:scale-[0.98] inline-flex items-center gap-1.5 focus:outline-none focus:ring-1 focus:ring-text-primary ${
                      isActive
                        ? 'bg-text-primary text-canvas shadow-sm font-semibold'
                        : 'bg-surface text-text-secondary border border-[rgba(230,216,195,0.7)] hover:text-text-primary hover:border-text-primary'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={isActive ? 'text-warm/80' : 'text-text-secondary/70'}>
                      ({tab.count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </ScrollReveal>

        {/* Multi-column Masonry Lookbook Grid (always opacity-100, never wrapped in ScrollReveal) */}
        <div
          key={activeSeries}
          role="tabpanel"
          aria-label={tabs.find((tab) => tab.key === activeSeries)?.label}
          className="columns-1 sm:columns-2 lg:columns-3 gap-4 sm:gap-5"
        >
          {visibleItems.map((item, idx) => {
            const title = t(`gallery.items.${item.id}.title`);
            const alt = t(`gallery.items.${item.id}.alt`);
            const seriesLabel = t(`gallery.series.${item.series}`);

            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => openLightbox(idx, e.currentTarget)}
                aria-label={`${title} — ${t('gallery.open_photo')}`}
                style={{ animationDelay: `${(idx % STEP) * 45}ms` }}
                className="stagger-card-enter group relative break-inside-avoid mb-4 sm:mb-5 w-full block text-left rounded-md overflow-hidden bg-warm/25 border border-[rgba(230,216,195,0.75)] shadow-card transition-all duration-300 hover:shadow-drawer active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-gold-accent/70 cursor-zoom-in"
              >
                <div
                  className="relative w-full overflow-hidden"
                  style={{ aspectRatio: `${item.width} / ${item.height}` }}
                >
                  <img
                    src={item.src}
                    alt={alt}
                    width={item.width}
                    height={item.height}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />

                  {/* Subtle top-right atelier expand indicator on desktop hover */}
                  <span
                    aria-hidden="true"
                    className="hidden sm:inline-flex items-center justify-center absolute top-3 right-3 w-8 h-8 rounded-full bg-text-primary/70 text-canvas backdrop-blur-sm opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300"
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 3h6m0 0v6m0-6l-7 7M9 21H3m0 0v-6m0 6l7-7"
                      />
                    </svg>
                  </span>

                  {/* Discreet bottom editorial caption on desktop hover / keyboard focus */}
                  <div
                    aria-hidden="true"
                    className="hidden sm:flex flex-col justify-end absolute inset-x-0 bottom-0 pt-14 pb-4 px-5 bg-gradient-to-t from-[#1E1B18]/85 via-[#1E1B18]/40 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300"
                  >
                    <span className="font-sans text-[10px] uppercase tracking-[0.16em] text-warm/90 font-medium mb-1">
                      {seriesLabel}
                    </span>
                    <span className="font-serif text-base leading-snug text-canvas">
                      {title}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Progressive Pagination */}
        {hasPagination && (
          <div className="mt-10 lg:mt-14 flex flex-col items-center gap-6">
            <div className="w-full max-w-xs flex flex-col items-center gap-2.5">
              <p
                id="gallery-progress-label"
                className="font-sans text-xs uppercase tracking-[0.14em] text-text-secondary font-medium text-center"
              >
                {`${t('gallery.showing_prefix')} ${shownCount} ${t('gallery.showing_of')} ${totalItems} ${t('gallery.showing_suffix')}`}
              </p>
              <div
                role="progressbar"
                aria-labelledby="gallery-progress-label"
                aria-valuenow={shownCount}
                aria-valuemin={0}
                aria-valuemax={totalItems}
                className="w-full h-[2px] bg-warm/70 rounded-full overflow-hidden"
              >
                <div
                  className="h-full bg-gold-accent transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="w-full sm:w-auto flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              {canShowMore && (
                <Button
                  variant="primary"
                  onClick={handleShowMore}
                  className="w-full sm:w-auto"
                >
                  {t('gallery.view_more')}
                </Button>
              )}
              {canShowLess && (
                <Button
                  variant="tertiary"
                  onClick={handleShowLess}
                  className="w-full sm:w-auto"
                >
                  {t('gallery.view_less')}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Editorial Lightbox */}
      {shouldRenderLightbox && renderedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('gallery.lightbox.dialog_label')}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={`fixed inset-0 z-50 flex flex-col justify-between p-3 sm:p-6 lg:p-8 select-none ${
            isLightboxVisible ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {/* Animated Backdrop */}
          <div
            aria-hidden="true"
            onClick={closeLightbox}
            className={`fixed inset-0 bg-[#F8F2E4]/15 backdrop-blur-md transition-opacity duration-300 ease-out ${
              isLightboxVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-36 sm:h-40 bg-gradient-to-b from-[#F8F2E4]/95 via-[#F8F2E4]/75 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[54%] sm:h-[46%] bg-gradient-to-t from-[#F8F2E4]/95 via-[#F8F2E4]/85 to-transparent" />
          </div>

          {/* Animated Content Container */}
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) closeLightbox();
            }}
            className={`relative z-10 flex-1 min-h-0 flex flex-col justify-between transition-all duration-300 ease-out ${
              isLightboxVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.97]'
            }`}
          >
            {/* Top Bar */}
            <div className="w-full max-w-layout mx-auto flex items-center justify-between text-[#1E1B18]">
              <div className="inline-flex items-center gap-3 text-[#1E1B18]">
                <span className="font-sans text-[11px] uppercase tracking-[0.18em] text-[#1E1B18] font-medium">
                  {`${renderedIndex + 1} / ${renderedTotal}`}
                </span>
                <span className="w-1 h-1 rounded-full bg-gold-accent hidden sm:inline-block" />
                <span className="hidden sm:inline-block font-sans text-[11px] uppercase tracking-[0.16em] text-[#2F2A25]">
                  {t(`gallery.series.${renderedItem.series}`)}
                </span>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeLightbox}
                aria-label={t('gallery.lightbox.close')}
                className="w-10 h-10 rounded-full border border-[#1E1B18]/35 bg-[#F8F2E4]/55 backdrop-blur-sm text-[#1E1B18] hover:bg-[#1E1B18] hover:text-[#F8F2E4] flex items-center justify-center transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gold-accent"
              >
                <svg
                  className="w-5 h-5 stroke-current"
                  viewBox="0 0 24 24"
                  fill="none"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Main Image Stage with Prev / Next */}
            <div
              onClick={(e) => {
                if (e.target === e.currentTarget) closeLightbox();
              }}
              className="flex-1 min-h-0 w-full max-w-layout mx-auto flex items-center justify-center gap-3 sm:gap-6 py-3 sm:py-4"
            >
              <button
                type="button"
                onClick={goToPrev}
                aria-label={t('gallery.lightbox.prev')}
                className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#1E1B18]/25 bg-[#F8F2E4]/55 backdrop-blur-sm text-[#1E1B18] hover:bg-[#1E1B18] hover:text-[#F8F2E4] transition-colors shrink-0 focus:outline-none focus:ring-2 focus:ring-gold-accent"
              >
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>

              <div
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeLightbox();
                }}
                className="relative h-full w-full min-h-0 flex items-center justify-center overflow-hidden"
              >
                <img
                  key={renderedItem.id}
                  src={renderedItem.src}
                  alt={t(`gallery.items.${renderedItem.id}.alt`)}
                  width={renderedItem.width}
                  height={renderedItem.height}
                  decoding="async"
                  className="lightbox-image-enter max-h-full max-w-full w-auto h-auto object-contain rounded-sm shadow-drawer"
                />
              </div>

              <button
                type="button"
                onClick={goToNext}
                aria-label={t('gallery.lightbox.next')}
                className="hidden sm:inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#1E1B18]/25 bg-[#F8F2E4]/55 backdrop-blur-sm text-[#1E1B18] hover:bg-[#1E1B18] hover:text-[#F8F2E4] transition-colors shrink-0 focus:outline-none focus:ring-2 focus:ring-gold-accent"
              >
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>

            {/* Bottom Caption & Catalog Link */}
            <div className="w-full max-w-3xl mx-auto border-t border-[#1E1B18]/20 pt-3.5 sm:pt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 text-[#1E1B18]">
              <div className="min-w-0">
                <span className="font-sans text-[10px] uppercase tracking-[0.18em] text-[#5E380E] font-semibold block mb-1">
                  {t(`gallery.series.${renderedItem.series}`)}
                </span>
                <h3 className="font-serif text-lg sm:text-2xl text-[#1E1B18] leading-snug mb-1">
                  {t(`gallery.items.${renderedItem.id}.title`)}
                </h3>
                <p className="font-sans text-xs sm:text-sm text-[#2F2A25] font-light leading-relaxed max-w-xl">
                  {t(`gallery.items.${renderedItem.id}.description`)}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-3 shrink-0 min-w-0">
                {/* Mobile Prev / Next controls */}
                <div className="flex sm:hidden items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={goToPrev}
                    aria-label={t('gallery.lightbox.prev')}
                    className="w-8 h-8 rounded-full border border-[#1E1B18]/25 bg-[#F8F2E4]/55 backdrop-blur-sm text-[#1E1B18] hover:bg-[#1E1B18] hover:text-[#F8F2E4] flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-gold-accent"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={goToNext}
                    aria-label={t('gallery.lightbox.next')}
                    className="w-8 h-8 rounded-full border border-[#1E1B18]/25 bg-[#F8F2E4]/55 backdrop-blur-sm text-[#1E1B18] hover:bg-[#1E1B18] hover:text-[#F8F2E4] flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-gold-accent"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>

                <Link
                  to={renderedItem.catalogTo}
                  onClick={closeLightbox}
                  className="inline-flex items-center gap-1.5 sm:gap-2 min-w-0 max-w-full px-3 py-2 sm:px-4 sm:py-2.5 rounded-btn border border-[#1E1B18]/35 bg-[#F8F2E4]/45 hover:bg-[#1E1B18] hover:text-[#F8F2E4] text-[#1E1B18] font-sans text-[10px] sm:text-[11px] uppercase tracking-[0.06em] sm:tracking-[0.14em] font-semibold whitespace-nowrap transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gold-accent"
                >
                  <span className="truncate">{activeCatalogLabel}</span>
                  <svg
                    className="w-3.5 h-3.5 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6l6 6-6 6" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
