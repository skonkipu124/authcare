# AuthCare

AuthCare is an interactive demo of a prior authorization workspace for clinics and pharmacies. Faxes are on the left, patients in the middle and prior authorization on the right. Open a patient to see their medications and the prior authorization for each one that needs it. AuthCare gathers what an insurer asks for, shows what is missing, and sends the prescriber only the question that needs clinical judgment.

**All data is synthetic.** There are no real patients, no backend and no network calls. AuthCare is not a medical device and must not be used for care.

![AuthCare with the closed Faxes panel on the left, an open patient in the middle and prior authorization on the right](docs/screenshot.png)

## Try it

**[Open the live demo](https://authcare.vercel.app)**

A guide bar at the top of the app leads through the story. Choose **Open Maya**, then follow the six steps:

1. Fax the clinic for a new HbA1c test.
2. Play the clinic's reply.
3. Add the result to the request.
4. Choose a reason and sign as the prescriber.
5. Submit the request.
6. Play the insurer, and approve or deny it.

Afterwards, open the other patients to see requests at every stage, check the handwritten fax, open the activity log, or choose **Direct to insurer** to see the FHIR data. **Reset demo** starts over.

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
