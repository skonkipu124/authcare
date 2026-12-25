# Deployment

The live site is [authcare.vercel.app](https://authcare.vercel.app). AuthCare is a static site. It needs no environment variables or database.

## Vercel

1. Open [vercel.com/new](https://vercel.com/new) and import this repository.
2. Keep the detected settings. The framework is Vite and the output folder is `dist`.
3. Select **Deploy**.

Vercel then deploys every push to `main` and creates a preview for each pull request. If visitors are asked to sign in, turn off Deployment Protection for production in the project's settings.

## Embedding

The site can be shown in an iframe. `vercel.json` sets no header that blocks framing, so keep it that way.

```html
<iframe src="https://authcare.vercel.app" title="AuthCare demo" allow="clipboard-write" style="width: 100%; height: 720px; border: 0"></iframe>
```

At 960 px and wider, give the frame at least 560 px of height. 680 px or more is comfortable.
