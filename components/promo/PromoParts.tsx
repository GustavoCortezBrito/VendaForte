"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Rotate3d } from "lucide-react";
import { PARTS, PRODUCTS, whatsappUrl, type MotionProductId, type PartPoint } from "./promo.config";
import { EASE_OUT, Eyebrow, FEATHER_STYLE, Reveal, TITLE, WhatsAppLink } from "./ui";

/**
 * "Conheça por dentro" da EFL302 B3 e da F4, no formato da seção da DS3 (PromoCloseUp).
 *
 * A DS3 gira por um vídeo de 360°; aqui o giro passa pelas vistas das renderizações oficiais da EP,
 * todas na mesma escala. Escolher uma peça leva a máquina à vista em que ela aparece melhor e aproxima
 * a câmera; arrastar (ou as setas do teclado) passa de vista em vista.
 */

/** Ampliação da câmera com uma peça escolhida, a mesma da DS3. */
const CAMERA_ZOOM = 1.45;
/** Troca automática de vista até a primeira interação, em ms. */
const IDLE_STEP = 2600;
/** Arraste horizontal, em px, que passa para a vista seguinte. */
const DRAG_STEP = 70;

const src = (productId: MotionProductId, view: string) => `/promo/partes/${productId}/${view}.webp`;

/** Câmera: amplia em torno da peça e a puxa até metade do caminho para o centro, sem descobrir a borda. */
function camera(point: [number, number] | null, on: boolean) {
  if (!point || !on) return { z: 1, tx: 0, ty: 0 };
  const z = CAMERA_ZOOM;
  const pan = (p: number) => Math.min(0, Math.max(100 * (1 - z), p * (1 - z) + (50 - p) * 0.5));
  return { z, tx: pan(point[0]), ty: pan(point[1]) };
}

export default function PromoParts({ productId }: { productId: MotionProductId }) {
  const { views, extraViews = [], alt, points } = PARTS[productId];
  const product = PRODUCTS[productId];
  const count = points.length;
  const demoUrl = whatsappUrl(`Olá! Quero agendar uma demonstração da EP ${product.shortName} na minha operação.`);

  const prefersReducedMotion = useReducedMotion();
  const viewerRef = useRef<HTMLDivElement>(null);
  const near = useInView(viewerRef, { once: true, margin: "600px 0px" });
  const inView = useInView(viewerRef, { amount: 0.3 });

  const [active, setActive] = useState(-1);
  const [view, setView] = useState(views[0]);
  const [touched, setTouched] = useState(false);

  // Giro automático lento, como o da DS3, até a primeira interação
  useEffect(() => {
    if (touched || !inView || prefersReducedMotion) return;
    const id = window.setInterval(() => {
      setView((current) => views[(views.indexOf(current) + 1) % views.length]);
    }, IDLE_STEP);
    return () => window.clearInterval(id);
  }, [touched, inView, prefersReducedMotion, views]);

  const select = (index: number) => {
    setTouched(true);
    const next = index === active ? -1 : index;
    setActive(next);
    if (next >= 0) setView(points[next].view);
  };

  /** Giro livre, por arraste ou teclado: solta a peça escolhida. */
  const rotate = (step: number) => {
    setTouched(true);
    setActive(-1);
    setView((current) => {
      const at = views.indexOf(current);
      // Da vista explodida, o giro volta para a de abertura
      return at < 0 ? views[0] : views[(at + step + views.length) % views.length];
    });
  };

  const previous = () => select(active <= 0 ? count - 1 : active - 1);
  const next = () => select((active + 1) % count);

  return (
    <section id="partes" className="scroll-mt-24 border-t border-white/[0.06] bg-ink py-24 lg:py-32">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 lg:grid-cols-12 lg:items-center lg:gap-8 lg:px-8">
        <div className="lg:col-span-5">
          <Reveal>
            <Eyebrow>Detalhe construtivo</Eyebrow>
            <h2 className={`mt-4 ${TITLE} text-white`}>Conheça a {product.shortName} por dentro</h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-neutral-400">
              Arraste para girar a máquina e toque nos pontos para ver cada componente.
            </p>
          </Reveal>

          <ol className="mt-10 hidden border-l border-white/10 lg:block">
            {points.map((point, index) => {
              const isActive = index === active;
              return (
                <li key={point.title} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-px top-0 h-full w-px transition-colors duration-500 ${
                      isActive ? "bg-red-500" : "bg-transparent"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => select(index)}
                    aria-pressed={isActive}
                    className="group w-full cursor-pointer rounded-r-lg py-3 pl-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60"
                  >
                    <span className="flex items-center gap-3">
                      <Marker number={index + 1} active={isActive} />
                      <span
                        className={`text-xl font-semibold tracking-tight transition-colors duration-500 ${
                          isActive ? "text-white" : "text-neutral-500 group-hover:text-neutral-300"
                        }`}
                      >
                        {point.title}
                      </span>
                    </span>
                    <motion.span
                      initial={false}
                      animate={{ height: isActive ? "auto" : 0, opacity: isActive ? 1 : 0 }}
                      transition={{ duration: 0.5, ease: EASE_OUT }}
                      className="block overflow-hidden"
                    >
                      <PointDetail productId={productId} point={point} className="pt-4" />
                    </motion.span>
                  </button>
                </li>
              );
            })}
          </ol>

          <WhatsAppLink href={demoUrl} className="mt-10 hidden lg:inline-flex">
            Agendar demonstração na minha operação
          </WhatsAppLink>
        </div>

        <div className="lg:col-span-7">
          <Viewer
            productId={productId}
            viewerRef={viewerRef}
            enabled={near}
            views={[...views, ...extraViews]}
            alt={alt}
            view={view}
            points={points}
            active={active}
            touched={touched}
            reduced={Boolean(prefersReducedMotion)}
            onSelect={select}
            onRotate={rotate}
          />

          {/* Barra de componentes, como na seção da DS3 */}
          <div className="mx-auto mt-4 flex max-w-xl items-center gap-2 rounded-full border border-white/10 bg-ink-raised p-1.5">
            <button
              type="button"
              onClick={previous}
              aria-label="Componente anterior"
              className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-neutral-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <p aria-live="polite" className="min-w-0 flex-1 truncate text-center text-sm">
              {active < 0 ? (
                <span className="text-neutral-500">Selecione um componente</span>
              ) : (
                <>
                  <span className="font-mono tabular-nums text-red-500">
                    {active + 1}/{count}
                  </span>
                  <span className="ml-2 font-medium text-white">{points[active].title}</span>
                </>
              )}
            </p>
            <button
              type="button"
              onClick={next}
              aria-label="Próximo componente"
              className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-neutral-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Celular: a descrição fica logo abaixo da máquina */}
          <div className="lg:hidden">
            {active >= 0 && (
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE_OUT }}
                className="mt-6"
              >
                <PointDetail productId={productId} point={points[active]} />
              </motion.div>
            )}
            <WhatsAppLink href={demoUrl} className="mt-10 w-full">
              Agendar demonstração pelo WhatsApp
            </WhatsAppLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Visualizador                                                               */
/* -------------------------------------------------------------------------- */

function Viewer({
  productId,
  viewerRef,
  enabled,
  views,
  alt,
  view,
  points,
  active,
  touched,
  reduced,
  onSelect,
  onRotate,
}: {
  productId: MotionProductId;
  viewerRef: React.RefObject<HTMLDivElement | null>;
  enabled: boolean;
  views: string[];
  alt: Record<string, string>;
  view: string;
  points: PartPoint[];
  active: number;
  touched: boolean;
  reduced: boolean;
  onSelect: (index: number) => void;
  onRotate: (step: number) => void;
}) {
  const drag = useRef<{ id: number; x: number } | null>(null);
  const focus = active >= 0 ? points[active].spots[view] ?? null : null;
  const { z, tx, ty } = camera(focus, active >= 0);
  const timing = reduced ? "none" : `transform 1.2s cubic-bezier(0.16, 1, 0.3, 1), left 1.2s cubic-bezier(0.16, 1, 0.3, 1), top 1.2s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s`;

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("button")) return;
    drag.current = { id: event.pointerId, x: event.clientX };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    if (Math.abs(dx) < DRAG_STEP) return;
    current.x = event.clientX;
    // Arrastar para a esquerda gira para a vista seguinte
    onRotate(dx < 0 ? 1 : -1);
  };

  const endDrag = () => {
    drag.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "ArrowLeft") onRotate(-1);
    else if (event.key === "ArrowRight") onRotate(1);
    else if (event.key === "Escape" && active >= 0) onSelect(active);
    else return;
    event.preventDefault();
  };

  return (
    <div
      ref={viewerRef}
      role="group"
      aria-label={`EP ${PRODUCTS[productId].shortName} em vários ângulos. Use as setas para girar.`}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
      className="relative mx-auto aspect-[5/4] w-full cursor-grab touch-pan-y select-none overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 active:cursor-grabbing"
      style={FEATHER_STYLE}
    >
      <div
        className="absolute inset-0 origin-top-left will-change-transform"
        style={{ transform: `translate(${tx}%, ${ty}%) scale(${z})`, transition: timing }}
      >
        {enabled &&
          views.map((key) => (
            <Image
              key={key}
              src={src(productId, key)}
              alt={key === view ? alt[key] : ""}
              aria-hidden={key === view ? undefined : true}
              fill
              sizes="(max-width: 1024px) 100vw, 60vw"
              className={`pointer-events-none object-contain transition-opacity duration-500 ${key === view ? "opacity-100" : "opacity-0"}`}
            />
          ))}
      </div>

      {points.map((point, index) => {
        const spot = point.spots[view];
        const isActive = index === active;
        // Na vista em que a peça não aparece, o ponto some
        const [x, y] = spot ?? [50, 50];
        return (
          <button
            key={point.title}
            type="button"
            onClick={() => onSelect(index)}
            aria-pressed={isActive}
            aria-label={`${index + 1}. ${point.title}`}
            tabIndex={spot ? 0 : -1}
            className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full focus-visible:outline-none"
            style={{
              left: `${tx + x * z}%`,
              top: `${ty + y * z}%`,
              opacity: spot && enabled ? 1 : 0,
              pointerEvents: spot ? "auto" : "none",
              transition: timing,
            }}
          >
            {!isActive && (
              <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-white/30 [animation-duration:2.4s]" />
            )}
            <Marker number={index + 1} active={isActive} large />
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute left-full top-1/2 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-full border border-white/15 bg-ink/80 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md sm:block"
              >
                {point.title}
              </span>
            )}
          </button>
        );
      })}

      <motion.p
        aria-hidden="true"
        initial={false}
        animate={{ opacity: touched ? 0 : 1 }}
        transition={{ duration: 0.6 }}
        className="pointer-events-none absolute left-1/2 top-6 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-ink/70 px-4 py-2 text-xs font-medium text-neutral-200 backdrop-blur-md"
      >
        <Rotate3d className="h-4 w-4 text-red-500" />
        Arraste para girar
      </motion.p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function Marker({ number, active, large = false }: { number: number; active: boolean; large?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`relative grid shrink-0 place-items-center rounded-full font-semibold tabular-nums shadow-[0_0_0_4px_rgba(13,13,13,0.45)] transition-colors duration-300 group-focus-visible:ring-2 group-focus-visible:ring-red-500 ${
        large ? "h-8 w-8 text-sm" : "h-6 w-6 text-xs"
      } ${active ? "bg-red-600 text-white" : "bg-white text-ink group-hover:bg-red-100"}`}
    >
      {number}
    </span>
  );
}

/** Foto de perto: a vista da peça ampliada em torno do ponto dela, como na DS3. */
function PointDetail({
  productId,
  point,
  className = "",
}: {
  productId: MotionProductId;
  point: PartPoint;
  className?: string;
}) {
  const [x, y] = point.spots[point.view];
  const zoom = 2.6;
  // A vista é 5:4 e o quadrado a corta pelos lados (object-cover): converte o x para o quadrado
  const originX = x * 1.25 - 12.5;
  return (
    <span className={`flex items-start gap-4 ${className}`}>
      <span className="relative block aspect-square w-24 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-ink-raised">
        <span className="absolute inset-0 block" style={{ transform: `scale(${zoom})`, transformOrigin: `${originX}% ${y}%` }}>
          <Image
            src={src(productId, point.view)}
            alt={`${point.title} da EP ${PRODUCTS[productId].shortName} em detalhe`}
            fill
            sizes={`${Math.round(96 * zoom)}px`}
            className="object-cover"
          />
        </span>
      </span>
      <span className="block max-w-sm text-[15px] leading-relaxed text-neutral-400">{point.description}</span>
    </span>
  );
}
