import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * Knows the type scale in globals.css: a `type-*` class drops earlier size, leading, font and
 * tracking classes (e.g. a shadcn component's `text-sm`) instead of both staying in the class list.
 */
const twMerge = extendTailwindMerge<'type'>({
  extend: {
    classGroups: {
      type: [
        {
          type: [
            'display',
            'h1',
            'h2',
            'h3',
            'h4',
            'lede',
            'body',
            'small',
            'caption',
            'label',
            'micro',
          ],
        },
      ],
    },
    conflictingClassGroups: {
      type: ['font-size', 'leading', 'font-family', 'tracking'],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
