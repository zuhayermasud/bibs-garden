import type { Metadata } from 'next'
import { Suspense } from 'react'

import { Footer } from '@/components/footer'
import { BackLink } from '@/components/garden/back-link'
import { NoteIndex, NoteIndexView, type NoteRow } from '@/components/garden/note-index'
import { formatDate, getNotes, isUrl, type Section, sourceHost, tendedDate } from '@/lib/garden'
import { pageMetadata, titleCase } from '@/lib/metadata'

export const sectionMetadata = (section: Section): Metadata =>
  pageMetadata({
    title: titleCase(section.title),
    description: section.description,
    path: section.href,
  })

/** Index page shared by every garden section (`/garden`, `/refs`). */
const SectionIndex = ({ section }: { section: Section }) => {
  // Only what the list needs crosses to the client; note bodies stay on the server
  const notes: NoteRow[] = getNotes(section).map((note) => ({
    slug: note.slug,
    title: note.title,
    description: note.description,
    tags: note.tags,
    tended: formatDate(tendedDate(note)),
    source: isUrl(note.source) ? sourceHost(note.source) : undefined,
  }))

  return (
    <>
      <main className="min-h-screen w-full bg-background text-foreground">
        <header className="px-6 pt-10 md:px-10">
          <BackLink href="/" label="home" />
        </header>

        <section className="mt-24 flex flex-col items-center md:mt-32">
          <p className="type-caption">zuhayer’s</p>
          <h1 className="type-display mt-10 h-[0.71em] w-full border-y border-border text-center">
            {section.title}
          </h1>
          <p className="type-body mt-10 max-w-md px-6 text-center text-subtle">{section.intro}</p>
          <p className="type-label mt-6 text-muted-foreground">
            {notes.length} {section.count}
          </p>
        </section>

        <section className="mt-20 pb-32">
          <Suspense fallback={<NoteIndexView notes={notes} basePath={section.href} />}>
            <NoteIndex notes={notes} basePath={section.href} />
          </Suspense>
        </section>
      </main>
      <Footer />
    </>
  )
}

export { SectionIndex }
