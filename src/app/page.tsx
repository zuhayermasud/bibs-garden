import Link from 'next/link'

import { CartridgeConsole } from '@/components/cartridges/console'
import { cartridges, markdown } from '@/components/cartridges/content'
import { Footer } from '@/components/footer'
import { TextRoll } from '@/components/ui/skiper-ui/skiper58'
import { INSTAGRAM_URL, isExternal } from '@/lib/site'

const shortcuts = [
  { label: 'notes', href: '/garden' },
  { label: 'references', href: '/refs' },
  { label: 'instagram', href: INSTAGRAM_URL },
]

export default function Home() {
  return (
    <CartridgeConsole cartridges={cartridges} markdown={markdown}>
      <section className="mt-35 mb-42 grid w-full gap-10 px-6 md:px-10 xl:grid-cols-2 xl:items-start">
        <h2 className="type-h2 max-w-[14ch] text-balance">already know what you want?</h2>
        <ul className="flex flex-col items-end">
          {shortcuts.map(({ label, href }) => {
            const text = (
              <TextRoll center className="type-h1">
                {label}
              </TextRoll>
            )

            return (
              <li key={label} className="relative flex cursor-pointer flex-col items-end">
                {isExternal(href) ? (
                  <a href={href} target="_blank" rel="noreferrer">
                    {text}
                  </a>
                ) : (
                  <Link href={href}>{text}</Link>
                )}
              </li>
            )
          })}
        </ul>
      </section>
      <Footer />
    </CartridgeConsole>
  )
}
