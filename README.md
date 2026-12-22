# CRM UI

An open-source CRM interface for small sales teams, with a deal pipeline, contact timelines and tasks. Built with Next.js, React and plain CSS.

[![Watch the walkthrough](media/walkthrough.jpg)](media/walkthrough.mp4)

**[Live demo](https://crm-ui-jade.vercel.app)** · **[Walkthrough video](media/walkthrough.mp4)**

## What it does

- **People:** each contact has a timeline of emails, notes and calls, the deal and its stage, and the next step.
- **Deals:** a pipeline board. Drag a card to another stage, or use the menu on the card.
- **Companies:** one row per company, with its people, total value and last activity.
- **Tasks:** everything due, grouped into late, today, next 7 days and later.
- **Search:** find a person, company or deal from anywhere with `⌘K` or `Ctrl K`.
- **Light and dark:** follows the system until you pick one.

Moves, messages, completed tasks and removed leads can be undone. It works on phones, and with a keyboard.

| Key | Action |
| --- | --- |
| `⌘K` / `Ctrl K` | Search everything |
| `C` | New lead |
| `J` / `K` | Next or previous lead |
| `/` | Search the list |
| `⌘ Enter` / `Ctrl Enter` | Send |

## Run it

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Make it yours

There is no backend. The people, companies and messages are fictional, nothing is emailed, and changes last until you reload the page.

- `content/leads.json` holds the sample data. Dates are relative to today, so the workspace always looks current.
- `content/copy.json` holds every word in the interface.
- `components/store.tsx` holds all state and actions. Replace these functions to connect your own API.
- `app/globals.css` holds the color tokens for both themes, at the top of the file.

## License

[MIT](LICENSE)
