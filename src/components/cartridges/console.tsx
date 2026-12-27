'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

import { isExternal } from '@/lib/site'
import { cn } from '@/lib/utils'
import type { Block, Cartridge } from './content'
import { artwork } from './files'

const Scene = dynamic(() => import('./scene').then((module) => module.Scene), { ssr: false })

/** How much of the console shows above the bottom edge, as a share of its height. */
const POKE = { home: 0.42, reading: 0.1 }
/** Milliseconds a cartridge gets to land before the console ducks out of the way of the text. */
const DUCK_AFTER = 700
/** Higher holds the console back for longer before it rises to the middle at the end of the page. */
const RESISTANCE = 2.4

const sizes = {
  '--cart': 'min(max(15vw, 150px), 24svh, 210px)',
  '--console': 'min(var(--cart) * 2.6, 92vw)',
} as CSSProperties

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount

let webgl: boolean | undefined
const hasWebgl = () => (webgl ??= !!document.createElement('canvas').getContext('webgl2'))
const noSubscription = () => () => {}

const go = (search: string) => {
  window.scrollTo({ top: 0, behavior: 'instant' })
  window.history.pushState(null, '', window.location.pathname + search)
}

/** Keeps a plain click on the page, and leaves cmd-click and friends to the browser. */
const inPage = (search: string) => (event: MouseEvent) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  go(search)
}

/** Places the console: poking out, ducked once a cartridge is in, centred at the end of the page. */
const useConsolePosition = (open: boolean, stage: RefObject<HTMLDivElement | null>) => {
  const ref = useRef<HTMLDivElement>(null)
  const ducked = useRef(false)

  useEffect(() => {
    const place = () => {
      const element = ref.current
      if (!element) return
      const view = window.innerHeight
      const height = element.offsetHeight
      // How far is left until the console's own screen is fully in view; negative once past it
      const left = (stage.current?.getBoundingClientRect().bottom ?? view) - view
      const end = clamp01(1 - left / (view * 0.9)) ** RESISTANCE
      const resting = view - height * (ducked.current ? POKE.reading : POKE.home)
      const centred = (view - height) / 2 + height * 0.1
      element.style.transform = `translate(-50%, ${mix(resting, centred, end) + Math.min(0, left)}px)`
    }
    place()
    const timer = setTimeout(
      () => {
        ducked.current = open
        place()
        // Lets the 3D scene know there is something new to draw
        window.dispatchEvent(new Event('resize'))
      },
      open ? DUCK_AFTER : 0,
    )
    const observer = new ResizeObserver(place)
    observer.observe(document.body)
    window.addEventListener('scroll', place, { passive: true })
    window.addEventListener('resize', place)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      window.removeEventListener('scroll', place)
      window.removeEventListener('resize', place)
    }
  }, [open, stage])

  return ref
}

const Blocks = ({ blocks }: { blocks: Block[] }) =>
  blocks.map(({ heading, text, links }, i) => (
    <section key={heading ?? i} className="mt-8 break-inside-avoid">
      {heading && <h3 className="type-body text-primary">{heading}</h3>}
      {text?.map((paragraph) => (
        <p key={paragraph} className="type-body mt-2 text-soft">
          {paragraph}
        </p>
      ))}
      {links && (
        <ul className="mt-2">
          {links.map(({ label, href, detail }) => (
            <li key={href} className="border-b border-border">
              <Link
                href={href}
                className="flex justify-between gap-4 py-3 hover:text-primary"
                {...(isExternal(href) && { target: '_blank', rel: 'noreferrer' })}
              >
                {label}
                <span className="type-label shrink-0 self-center text-muted-foreground">
                  {detail}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  ))

const Tools = ({ markdown, className }: { markdown: string; className?: string }) => {
  const [message, setMessage] = useState('')

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setMessage(done)
    } catch {
      setMessage('couldnt copy')
    }
  }
  const share = async () => {
    if (!navigator.share) return copy(window.location.href, 'link copied')
    try {
      await navigator.share({ title: document.title, url: window.location.href })
    } catch {
      // Closing the share sheet rejects too, and needs no message
    }
  }

  const button = 'cursor-pointer border border-current/40 uppercase px-3 py-2 hover:border-current'
  return (
    <div className={cn('type-label flex flex-wrap items-center gap-2', className)}>
      <Link
        prefetch={false}
        href="?view=simple"
        onClick={inPage('?view=simple')}
        className={button}
      >
        simple version
      </Link>
      <button type="button" onClick={share} className={button}>
        share
      </button>
      <button type="button" onClick={() => window.print()} className={button}>
        save as pdf
      </button>
      <button
        type="button"
        onClick={() => copy(markdown, 'copied for ai')}
        className={cn(button, 'border-dashed')}
      >
        copy for ai (experimental)
      </button>
      <output>{message}</output>
    </div>
  )
}

const SimpleVersion = ({ cartridges }: { cartridges: Cartridge[] }) => (
  <div className="mx-auto max-w-3xl px-6 py-12">
    <h1 className="type-h2">Zuhayer Masud</h1>
    {cartridges.map(({ id, title, blocks }) => (
      <section key={id} className="mt-12 border-t border-border pt-4">
        <h2 className="type-h3">{id}</h2>
        {title && <p className="mt-4 text-lg">{title}</p>}
        <Blocks blocks={blocks} />
      </section>
    ))}
  </div>
)

type ConsoleProps = {
  cartridges: Cartridge[]
  markdown: string
  /** What follows the console's own screen at the bottom of the page */
  children: ReactNode
}

const Console = ({
  cartridges,
  markdown,
  children,
  params,
}: ConsoleProps & { params: Pick<URLSearchParams, 'get'> }) => {
  const simple = params.get('view') === 'simple'
  const current = cartridges.find(({ id }) => id === params.get('open'))
  const [hovered, setHovered] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const webglAvailable = useSyncExternalStore(noSubscription, hasWebgl, () => false)
  const stageRef = useRef<HTMLDivElement>(null)
  const consoleRef = useConsolePosition(!!current, stageRef)
  const rowRef = useRef<HTMLUListElement>(null)

  return (
    <>
      <style>{`body > header { position: relative; z-index: 31; background: var(--background) }
      @media print {
        body > header { display: none }
        :root, .dark {
          --theme-bg: #fff; --theme-bg2: #ccc; --theme-accent: #000;
          --theme-fg: #000; --theme-fg2: #000; --theme-fg4: #444;
        }
      }`}</style>

      {/* Always in the page, because this is also what gets printed */}
      <div className={cn(!simple && 'hidden print:block')}>
        <div className="flex flex-wrap gap-2 border-b border-border px-6 py-3 md:px-10 print:hidden">
          <Link
            prefetch={false}
            href="?"
            onClick={inPage('')}
            className="type-label mr-auto py-2 text-primary"
          >
            back to cartridges
          </Link>
          <Tools markdown={markdown} className="[&>a]:hidden" />
        </div>
        <SimpleVersion cartridges={cartridges} />
      </div>

      <main className={cn('relative print:hidden', simple && 'hidden')} style={sizes}>
        {/* The slotted cartridge's artwork, behind everything */}
        <div aria-hidden className="fixed inset-0 bg-background">
          {cartridges.map(({ id }) => (
            <div
              key={id}
              className={cn(
                'absolute inset-0 bg-cover bg-center transition-opacity duration-300 motion-reduce:transition-none',
                current?.id === id ? 'opacity-100 delay-200' : 'opacity-0',
              )}
              style={{ backgroundImage: `url(${artwork(id)})` }}
            />
          ))}
        </div>

        <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border bg-background px-6 py-3 md:px-10">
          {current && (
            <nav aria-label="cartridges" className="type-label flex gap-4">
              {cartridges.map(({ id }) => (
                <a
                  key={id}
                  href={`?open=${id}`}
                  onClick={inPage(`?open=${id}`)}
                  aria-current={current.id === id ? 'page' : undefined}
                  className="py-2 hover:text-primary aria-[current]:text-primary aria-[current]:underline"
                >
                  {id}
                </a>
              ))}
            </nav>
          )}
          <Tools markdown={markdown} className={cn(current && 'max-md:hidden')} />
        </div>

        {/* Stays laid out while a cartridge is in, so the 3D ones know where to come back to */}
        <div
          inert={!!current}
          className={cn(
            'flex h-[calc(100svh-8rem)] min-h-105 flex-col pt-8 transition-opacity duration-200 md:pt-12',
            current && 'pointer-events-none absolute inset-x-0 top-14 opacity-0',
          )}
        >
          <h1 className="type-lede relative px-6 md:px-10 lg:w-3/4">
            im Zuhayer, a designer in Bangladesh (no, not India). i design stuff people actually
            wear, play and use
          </h1>
          <div
            className="relative flex flex-1 items-center overflow-x-auto overflow-y-hidden"
            style={{ paddingBottom: 'calc(var(--console) * 0.18)' }}
          >
            <ul ref={rowRef} className="mx-auto flex w-max gap-[calc(var(--cart)*0.35)] px-6">
              {cartridges.map(({ id }) => (
                <li key={id} style={{ width: 'var(--cart)' }}>
                  <a
                    href={`?open=${id}`}
                    onClick={inPage(`?open=${id}`)}
                    onPointerEnter={() => setHovered(id)}
                    onPointerLeave={() => setHovered(null)}
                    onFocus={() => setHovered(id)}
                    onBlur={() => setHovered(null)}
                    className="block outline-offset-8 focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span className="sr-only">{id}</span>
                    {/* oxlint-disable-next-line nextjs/no-img-element -- same file as the 3D texture */}
                    <img
                      src={artwork(id)}
                      alt=""
                      className={cn('aspect-[302.2/313.4] w-full', ready && 'opacity-0')}
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {current && (
          <article
            key={current.id}
            className="relative mx-4 mt-[24svh] max-w-4xl animate-in bg-background px-6 py-12 delay-200 duration-300 fill-mode-both fade-in slide-in-from-bottom-4 motion-reduce:animate-none md:mx-10 lg:mx-auto md:px-16 md:py-16"
          >
            <h1 className="type-h1">{current.id}</h1>
            {current.title && <h2 className="mt-6 text-xl text-balance">{current.title}</h2>}
            <Blocks blocks={current.blocks} />
          </article>
        )}

        <div className="h-[50svh]" />
        <div ref={stageRef} className="relative flex h-svh flex-col justify-end pb-8">
          <Tools markdown={markdown} className="justify-center px-6" />
        </div>
        <div className="relative bg-background">{children}</div>

        {/* Always placed by the page, so it works without WebGL. The 3D console copies its position. */}
        <div
          ref={consoleRef}
          className={cn(
            'pointer-events-none fixed top-0 left-1/2 z-20',
            !webglAvailable && 'transition-transform duration-200 motion-reduce:transition-none',
          )}
          style={{ width: 'var(--console)', height: 'calc(var(--console) * 0.6)' }}
        >
          {!ready && (
            <>
              {current && (
                // oxlint-disable-next-line nextjs/no-img-element -- same file as the 3D texture
                <img
                  src={artwork(current.id)}
                  alt=""
                  className="absolute left-1/2 w-[38.5%] -translate-x-1/2 -translate-y-[40%]"
                />
              )}
              <div className="absolute inset-0 rounded-lg rounded-b-3xl border border-muted-foreground bg-border" />
            </>
          )}
          {current && (
            <button
              type="button"
              onClick={() => go('')}
              className="type-label pointer-events-auto absolute bottom-full left-1/2 -translate-x-1/2 cursor-pointer w-[38.5%] text-transparent outline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              style={{ height: '26%' }}
            >
              <span className="bg-current/0 px-2 py-1 [button:hover_&]:bg-background [button:focus-visible_&]:bg-background [button:focus-visible_&]:text-foreground">
                eject
              </span>
            </button>
          )}
        </div>

        {webglAvailable && !simple && (
          <div aria-hidden className="pointer-events-none fixed inset-0 z-10">
            <Scene
              ids={cartridges.map(({ id }) => id)}
              open={current?.id}
              hovered={hovered}
              rowRef={rowRef}
              consoleRef={consoleRef}
              onReady={setReady}
            />
          </div>
        )}
      </main>
    </>
  )
}

const ConsoleFromUrl = (props: ConsoleProps) => <Console {...props} params={useSearchParams()} />

/** The fallback is the home row, so the prerendered HTML has the page in it */
export function CartridgeConsole(props: ConsoleProps) {
  return (
    <Suspense fallback={<Console {...props} params={new URLSearchParams()} />}>
      <ConsoleFromUrl {...props} />
    </Suspense>
  )
}
