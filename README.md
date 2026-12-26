# AuthCare

AuthCare is an interactive demo of a prior authorization workspace for hospital prior authorization specialists. Faxes are on the left, patients in the middle and prior authorization on the right. Every medication, result, problem, allergy, encounter and insurance plan is a record you can open, edit and follow to the records it is connected to. AuthCare gathers what a payer asks for, shows what is missing, and sends the provider only the question that needs clinical judgment.

**All data is synthetic.** There are no real patients, no backend and no network calls. Changes are kept only in your own browser, and the demo starts over an hour after your last change. Do not enter real patient information. AuthCare is not a medical device and must not be used for care.

![AuthCare with the patient list sorted by urgency in the middle and every prior authorization request on the right](docs/screenshot.png)

## Try it

**[Open the live demo](https://authcare.vercel.app)**

A guide bar at the top of the app leads through the story. Choose **Sign in** (the demo details are already filled in) and **Open Maya**, then follow the eight steps:

1. Request a new HbA1c from the outside lab.
2. Faxes opens on the sent fax. Simulate the lab's reply there.
3. Compare the reply with the payer's criterion, side by side, and attach it.
4. Send the request to Dr. Okafor.
5. Switch to the provider view, choose the clinical rationale and sign.
6. Back as the specialist, submit the request.
7. Simulate the payer, and approve or deny it. A denial shows the criterion the payer turned down, and leads to an appeal letter.
8. After an approval, notify the pharmacy and the patient.

Then use it like software:

- Open any medication to send a refill, edit, discontinue or remove it, or to start a prior authorization.
- Enter a result and watch the request that needs it update.
- Add a patient, search across records, or send a fax.
- Choose **View FHIR** on a record, or **Export FHIR** on a patient, to get the data as FHIR R4 JSON.

You can also open the other patients to see requests at every stage, check the handwritten fax, open the audit log, or choose **Direct to payer** to see the FHIR data. **Reset demo** clears your changes and starts over.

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
