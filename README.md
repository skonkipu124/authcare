# AuthCare

AuthCare is an interactive demo of a prior authorization workspace that sits on top of a pharmacy or health record system. It gathers the evidence a payer asks for, shows what is missing, and sends the prescriber only the question that needs clinical judgment.

**All data is synthetic.** There are no real patients, no backend and no network calls. AuthCare is not a medical device and must not be used for care.

![AuthCare with the intake queue on the left, the mock chart in the center and the prior authorization workspace on the right](docs/screenshot.png)

## Try it

**[Open the live demo](https://authcare.vercel.app)**

A guide bar at the top of the app leads through the story in six steps:

1. Request an updated HbA1c lab from the clinic.
2. Simulate the clinic's reply.
3. Attach the lab to the prior authorization.
4. Sign the attestation as the prescriber.
5. Submit the request.
6. Play the payer, and approve or deny it.

Afterwards, switch to Phase 2 to see the FHIR payloads, open the audit log, or verify the smudged fax in the intake queue. **Reset Demo** starts over.

## Run it locally

You need Node.js 22.12 or later.

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Builds the site into `dist/` |
| `npm run lint` | Checks the code with ESLint |
| `npm test` | Runs the unit tests |
| `npm run test:e2e` | Runs the browser tests (first run `npx playwright install chromium`) |

## Built with

React 19, Vite, Tailwind CSS, Lucide icons, Vitest and Playwright.

## Documents

- [Product brief](docs/PRODUCT.md): the problem, users, scope and rules
- [Architecture](docs/ARCHITECTURE.md): how the code is organized and how state moves
- [Deployment](docs/DEPLOYMENT.md): Vercel setup and embedding
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)
