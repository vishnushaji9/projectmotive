# Year in Motion — 2027

A responsive 2027 vision board and planner. It uses browser local storage; tasks and progress stay in the browser where they were entered and are not shared between visitors or devices.

## Publish free with GitHub Pages

1. Create a **public** repository on GitHub (for example, `year-in-motion-2027`). Leave the options to add a README, license, or `.gitignore` unchecked.
2. From this project folder, run the following commands, replacing `YOUR-USERNAME` with your GitHub username:

   ```sh
   git init -b main
   git add index.html styles.css app.js README.md .github/workflows/deploy-pages.yml
   git commit -m "Add 2027 vision board and planner"
   git remote add origin https://github.com/YOUR-USERNAME/year-in-motion-2027.git
   git push -u origin main
   ```

3. On GitHub, open the repository’s **Settings → Pages** and choose **GitHub Actions** as the build and deployment source.
4. Open **Actions** and wait for **Deploy website to GitHub Pages** to finish. The site URL will be shown in the deployment details and under **Settings → Pages**. For this example repository, it will be `https://YOUR-USERNAME.github.io/year-in-motion-2027/`.

The workflow redeploys the site automatically whenever you push a change to `main`. GitHub Pages is free for public repositories. The website is public, so don’t put sensitive information in it. Planner data is saved locally in each browser and does not sync across devices.

## Deploy with Vercel

This is a static HTML, CSS, and JavaScript site. `vercel.json` disables a build command and serves the project root directly.

1. Sign in to [Vercel](https://vercel.com/) and choose **Add New → Project**.
2. Import the `vishnushaji9/projectmotive` GitHub repository and authorize Vercel to access it if asked.
3. Keep the framework preset as **Other** and deploy. The settings in `vercel.json` configure the output directory.

Vercel will deploy the `main` branch and automatically redeploy future pushes. Planner data remains in each visitor’s browser.
