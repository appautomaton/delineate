# Working on delineate

## Each piece of work gets a worktree

Open a worktree and a branch for each piece of work, so main always holds what is live:

    git worktree add .claude/worktrees/<name> -b <name>

When the work is done, fast-forward main to the branch in the main checkout and push main from there.
Once the push has published the site, remove the worktree and delete the branch (`git worktree remove`,
`git branch -d`). Locally, main is the only branch left between pieces of work.

## No new packages, and one `node_modules`

The site ships no packages, and the build uses the few pinned in `package.json`. Write what is missing rather
than add a package; if one is truly needed, ask the user first. A worktree uses the main checkout's
`node_modules`, which Node finds from inside `.claude/worktrees/`: never run `npm install` in one.

## Pushing main publishes the site

The pre-push hook (`.githooks/pre-push`, which `npm install` turns on) builds the site from the checkout
and publishes it to gh-pages before main goes up. Merging is therefore releasing: before main moves, run
`npm run check` and look at the work in a browser, the way its audience will meet it. The hook builds
what is committed, so push from a clean checkout whose HEAD is the main being pushed.

## Screenshots

Save a screenshot with `photograph()` from `portraits/harness/browser.ts`: WebP at quality 95, a quarter of a
PNG's size or less. PNG is for pixels that a tool measures. Look through headless Chrome (`launch()`), so that
no window opens on the user's screen, and close it when done.

## What is tested

Look in Chrome, by day and by night, at the widths of a phone, a tablet and a desktop. A phone is tested for its width
alone: no slowed processor, for today's phones are as fast as a desktop. Safari and Firefox are not opened. They are served by
sound code: read what was changed for anything they lack, and give it a way round (`@supports`, a prefix, a still).

## Skills

The skills in `.agents/skills/` hold how each work is made and what done means for it. Before changing
a work, load its skill, and keep the skill true to the code when the code changes. A new style starts
as a skill, and the work is drawn from it.
