# StudyFlow AI

A dark, English-language study assistant starter project. The static frontend is hosted on GitHub Pages; a Cloudflare Worker securely proxies requests to the Gemini API.

## Features
- PDF upload (up to 15 MB in this starter) or pasted notes
- AI-generated structured summary
- Practice quiz
- Interactive flashcards
- Ask questions about the material
- Export the current generated text using the browser's Print → Save as PDF

## 1. Get a Gemini API key
1. Open [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Create an API key.
3. Keep it private. Never put it in `app.js` or commit it to GitHub.

## 2. Deploy the API Worker
1. Create a Cloudflare account and install Node.js on your computer.
2. Open a terminal in the `worker` folder.
3. Run `npx wrangler login` and follow the browser sign-in.
4. Run `npx wrangler secret put GEMINI_API_KEY` and paste your Gemini API key when prompted.
5. Run `npx wrangler deploy`.
6. Copy the deployed Worker URL, usually `https://studyflow-ai-api.<your-subdomain>.workers.dev`.

For local development, you can run `npx wrangler dev` after creating a `worker/.dev.vars` file containing `GEMINI_API_KEY="your-key"`. Never commit that file.

## 3. Connect the frontend
1. Open `app.js` in the project root.
2. Replace `PASTE_YOUR_CLOUDFLARE_WORKER_URL_HERE` with your Worker URL, including `https://`.
3. Save the file.

## 4. Publish on GitHub Pages
1. Create a new GitHub repository named `studyflow-ai`.
2. Upload the project files and folders to the repository root (do not upload your API key or `.dev.vars`).
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **GitHub Actions** as the source.
5. The included `.github/workflows/pages.yml` workflow will publish the site automatically after you push to `main`.
6. Open the repository **Actions** tab and wait for the Pages workflow to complete. Your site URL will look like `https://YOUR-USERNAME.github.io/studyflow-ai/`.

## 5. Use it
Open your site, upload a PDF or paste notes, and click **Generate study pack**. Use the result tabs or toolkit to create a quiz, flashcards, or ask questions. Export notes with **Export PDF** and choose **Save as PDF** in the print dialog.

## Notes
- The AI features require a deployed Worker and a valid Gemini API key. API usage may be subject to Google's current quotas and pricing.
- This starter does not store uploaded documents on a server or implement user accounts. The PDF is sent to the Worker for the AI request.
- The Worker uses permissive CORS (`*`) for easy first deployment. For a public production app, restrict allowed origins to your GitHub Pages domain and add rate limiting/abuse protection.
- GitHub Pages sites are public on the internet. Do not upload private study files, API keys, or personal information to the repository.
