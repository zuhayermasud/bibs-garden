import { getNotes, sections, tendedDate, formatDate } from '@/lib/garden'
import { INSTAGRAM_URL, SITE_URL } from '@/lib/site'

export type Block = {
  heading?: string
  text?: string[]
  links?: { label: string; href: string; detail?: string }[]
}
export type Cartridge = { id: string; title?: string; blocks: Block[] }

const latestNotes = getNotes(sections.garden)
  .toSorted((a, b) => (tendedDate(b) ?? '').localeCompare(tendedDate(a) ?? ''))
  .slice(0, 5)

/** One source for the cartridges, the simple version, the PDF and the "copy for ai" text. */
export const cartridges: Cartridge[] = [
  {
    id: 'work',
    title: 'people recognise the skeleton before the product',
    blocks: [
      {
        heading: 'the pipe dream',
        text: [
          'i wanted a small model on my 16gb mac to turn my obsidian notes into actual editorial layouts',
        ],
      },
      {
        heading: 'what went wrong',
        text: [
          'the first version had preset layouts, the model just put text in them. it got stale very fast, people recognise the skeleton faster than they recognise the product',
          'so i thought about letting it make new layouts, but letting a small model freely edit html is the easiest way to break it. and if a frontier model has to make every layout first, the whole thing is overkill',
        ],
      },
      {
        heading: 'the decision',
        text: [
          'instead of the model writing the code, it arranges it. i design the pieces, the model decides what deserves attention and where it goes, and code checks that it fits',
        ],
      },
      {
        heading: 'where its at',
        text: [
          'in the first blind test i picked the models layouts as my favourite. it still runs pieces off the grid sometimes, so code has to take over',
        ],
      },
      {
        heading: 'what im still not sure about',
        text: ['is it even worth it when paper and canva exist? i dont know yet'],
      },
      {
        heading: 'Borrowed Medicine',
        text: [
          '1st place, game jam 2026',
          'a game about mixing potions for sick patients before their time runs out. waiting 5 seconds for a potion to boil was boring, so i brought in three patients at once, but then it was too hard to mess up and i had to rethink it again. i did the art and design direction, claude wrote the code',
          'i also got 2nd and 3rd in earlier game jams',
        ],
      },
      {
        heading: 'school varsity jacket',
        text: [
          'a maroon and white jacket for South Breeze School, with a wolf mascot on the back. the school still sells it every year',
        ],
      },
      { heading: 'C9B jersey', text: ['around 50 sold to my classmates'] },
    ],
  },
  {
    id: 'about',
    blocks: [
      {
        heading: 'who',
        text: [
          'im Zuhayer, a designer in Bangladesh (no, not India). i design stuff people actually wear, play and use. also stupidly good at mario kart',
        ],
      },
      {
        heading: 'so far',
        text: [
          'i started out making silly things in photoshop way way back, and somewhere along the way i got more interested in how design changes what people do. since then ive made a jacket my school sells every year, a jersey my classmates bought and a game that won a game jam',
        ],
      },
      {
        heading: 'currently',
        text: [
          'teaching a small AI model on my mac to lay out my instagram posts. i design the pieces, it decides where they go, so the taste is still my problem',
        ],
      },
    ],
  },
  {
    id: 'garden',
    blocks: [
      {
        text: [
          'a digital garden, its where i think out loud. notes, half finished ideas and stuff i learnt while making the work, some of it is messy and thats kinda the point',
        ],
      },
      {
        heading: 'notes',
        links: [
          ...latestNotes.map((note) => ({
            label: note.title,
            href: `${sections.garden.href}/${note.slug}`,
            detail: formatDate(tendedDate(note)),
          })),
          {
            label: 'all notes',
            href: sections.garden.href,
            detail: String(getNotes(sections.garden).length),
          },
        ],
      },
      {
        heading: 'references',
        links: [
          {
            label: 'all references',
            href: sections.refs.href,
            detail: String(getNotes(sections.refs).length),
          },
        ],
      },
    ],
  },
  { id: 'instagram', blocks: [{ links: [{ label: 'zuhayermasud', href: INSTAGRAM_URL }] }] },
]

const blockMarkdown = ({ heading, text = [], links = [] }: Block) => [
  ...(heading ? [`### ${heading}`] : []),
  ...text,
  ...(links.length
    ? [links.map((link) => `- [${link.label}](${new URL(link.href, SITE_URL)})`).join('\n')]
    : []),
]

export const markdown = [
  '# Zuhayer Masud',
  ...cartridges.flatMap(({ id, title, blocks }) => [
    `## ${id}`,
    ...(title ? [`**${title}**`] : []),
    ...blocks.flatMap(blockMarkdown),
  ]),
].join('\n\n')
