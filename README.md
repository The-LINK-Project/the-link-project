# The LINK Project website

English lessons, a speaking tutor, surveys and an admin area for migrant workers in Singapore. Built with Next.js, and live at [thelinkproject.org](https://thelinkproject.org).

The phone app and its server are in a separate repository, [the-link-mobile](https://github.com/The-LINK-Project/the-link-mobile). Both use the same accounts.

## Run it on your computer

```bash
npm install
cp .env.example .env.local      # then fill it in
node scripts/check-env.mjs      # says what is missing; never prints a value
npm run dev                     # http://localhost:3000
```

`.env.example` says what each setting is for. **Your computer and the live site currently use the same database**, so anything you change while developing is changed for real.

```bash
npm test                        # uses its own temporary database, never the real one
npm run build
npm run format
```

## What is where

| Folder | What it holds |
|---|---|
| `app/[locale]/(root)/` | The pages learners see: home, `dashboard`, `lessons`, `ethics`, surveys, `outreach` |
| `app/[locale]/admin/` | The admin area. Who gets in is a list in `lib/config/admin.ts` |
| `app/[locale]/(root)/legacy/` | The first version of the lessons and games. Nothing links to it |
| `app/api/` | `tutor/turn` answers the speaking tutor; `webhook/clerk` hears about account changes |
| `components/` | What pages are built from. `learn` and `speaking` are the current lessons; `lesson`, `quiz`, `games` and `results` belong to legacy |
| `lib/lessons/data/` | The lessons themselves. **Copied by hand to the app**, so change both |
| `lib/speaking/` | The tutor. Also copied to and from the app's API |
| `lib/progress/` | Which lessons a learner has finished |
| `lib/actions/`, `lib/database/` | Reading and saving data |
| `messages/` | The text of the site in each language |
| `scripts/` | One-off jobs, and recording the lesson audio |

## The services behind it

| Service | What it does |
|---|---|
| Vercel | Runs the site. Every merge to `main` goes live |
| Clerk | Accounts and sign-in, shared with the app |
| MongoDB Atlas | The database |
| Google Gemini | The speaking tutor and the LINK Assistant |
| EmailJS | The contact form |
