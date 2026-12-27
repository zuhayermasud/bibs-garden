# Portfolio content and design brief

Agreed 28 Dec 2026. Quoted copy is in Zuhayer's own voice: lowercase, no apostrophes, no em dashes. Keep it that way.

## Position

A designer in Bangladesh who makes stuff people actually wear, play and use. The site should show who he is, for clients, commissions, internships and uni alike.

The rule: finished or used goes in work, everything else goes in the garden. The grid engine is the one exception.

The intro and about copy live in `src/app/page.tsx`.

## Work

Launch with two big projects and one small row.

### 1. Grid engine (big, in progress)

> **people recognise the skeleton before the product**
>
> **the pipe dream**
> i wanted a small model on my 16gb mac to turn my obsidian notes into actual editorial layouts
>
> **what went wrong**
> the first version had preset layouts, the model just put text in them. it got stale very fast, people recognise the skeleton faster than they recognise the product
>
> so i thought about letting it make new layouts, but letting a small model freely edit html is the easiest way to break it. and if a frontier model has to make every layout first, the whole thing is overkill
>
> **the decision**
> instead of the model writing the code, it arranges it. i design the pieces, the model decides what deserves attention and where it goes, and code checks that it fits
>
> **where its at**
> in the first blind test i picked the models layouts as my favourite. it still runs pieces off the grid sometimes, so code has to take over
>
> **what im still not sure about**
> is it even worth it when paper and canva exist? i dont know yet

To add: a line saying it was built with Claude Code.

### 2. Borrowed Medicine (big)

> **1st place, game jam 2026**
> a game about mixing potions for sick patients before their time runs out. waiting 5 seconds for a potion to boil was boring, so i brought in three patients at once, but then it was too hard to mess up and i had to rethink it again. i did the art and design direction, claude wrote the code
>
> i also got 2nd and 3rd in earlier game jams

### 3. Stuff people wear (small row, one image each)

> **school varsity jacket**
> a maroon and white jacket for South Breeze School, with a wolf mascot on the back. the school still sells it every year

> **C9B jersey**
> around 50 sold to my classmates

Put the year on each. Prefer photos of the real clothes over mockups, all shot the same way.

### Not launching

DIAL: only the logo is finished, so leave it out or show a small before and after. Lilaboty, Boshonto and the DIAL guidelines go in the garden as "unfinished".

## Garden

- No tags to maintain. The vault folders do the sorting.
- Start here: 5 notes picked by hand.
- Notes, then references on a quieter page inside the garden.
- Each project links to the notes behind it.
- Canvas files stay private. Each finished project gets one written note plus a zoomed-out canvas screenshot.

## Design direction (proposed)

- Home: four cartridges (work, about, garden, instagram) with the intro line above. Clicking one slots it into a console and opens that page.
- The console is his own design, not a copy of the 3DS.
- Each cartridge label's artwork becomes that page's header.
- Inside pages stay calm and type led, on the existing Gruvbox tokens and type scale.
- Build it flat first, no WebGL. Slot-in under about half a second, played in full only the first time.
- Every cartridge is a normal link to a normal page, so it works on phones and without the animation.

Next step: Zuhayer draws the "work" cartridge, front view with its label. In parallel, a grey-box prototype to test the slot-in movement.

## Open questions

- Is the maroon and white "SBS Wolves" jacket the one the school sells?
- Was Borrowed Medicine made alone or with a team, and what were the other two jam games?
- Which newer work is missing?
- Are there photos of people wearing the jacket or jersey?
