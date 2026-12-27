import Link from 'next/link'

import { Footer } from '@/components/footer'
import { TextRoll } from '@/components/ui/skiper-ui/skiper58'
import { INSTAGRAM_URL, isExternal } from '@/lib/site'

/** Laid out after Adam Katz's about page: a small label over each large statement. */
const statements = [
  {
    label: 'who',
    text: 'im Zuhayer, a designer in Bangladesh (no, not India). i design stuff people actually wear, play and use. also stupidly good at mario kart',
  },
  {
    label: 'so far',
    text: 'i started out making silly things in photoshop way way back, and somewhere along the way i got more interested in how design changes what people do. since then ive made a jacket my school sells every year, a jersey my classmates bought and a game that won a game jam',
  },
  {
    label: 'currently',
    text: 'teaching a small AI model on my mac to lay out my instagram posts. i design the pieces, it decides where they go, so the taste is still my problem',
  },
  {
    label: 'what is this',
    text: 'a digital garden, its where i think out loud. notes, half finished ideas and stuff i learnt while making the work, some of it is messy and thats kinda the point',
  },
]

const shortcuts = [
  { label: 'notes', href: '/garden' },
  { label: 'references', href: '/refs' },
  { label: 'instagram', href: INSTAGRAM_URL },
]

export default function About() {
  return (
    <>
      <main className="w-full overflow-hidden bg-background text-foreground">
        <h1 className="sr-only">About</h1>

        <div className="flex flex-col gap-20 px-6 pt-16 md:gap-28 md:px-10 md:pt-24">
          {statements.map(({ label, text }) => (
            <section key={label}>
              <h2 className="type-body text-primary">{label}</h2>
              <p className="type-lede mt-3 lg:w-3/4">{text}</p>
            </section>
          ))}
        </div>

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
      </main>
      <Footer />
    </>
  )
}
