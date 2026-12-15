# Landon Zimmerman — Engineering Portfolio

A dependency-free mechanical engineering and robotics portfolio built with HTML, CSS, vanilla JavaScript, and JSON. It is designed to deploy directly from the repository root on GitHub Pages; there is no build step.

## GitHub Pages

In the repository, open **Settings → Pages**, choose **Deploy from a branch**, then select `main` and `/(root)`. The page loads project data from `projects.json`, so view the site through GitHub Pages or a local web server rather than opening `index.html` directly as a `file://` URL.

## How to Add a New Project

1. Add your project images to the repository and use their relative paths in the JSON (for example, `assets/my-project/thumbnail.jpg`).
2. Copy the blank project object below into `projects.json`, replace every placeholder, and add a comma between adjacent objects.
3. Keep the projects in newest-first order. Use one of the existing category names exactly: `Robotics & Research`, `Competitions & Leadership`, or `Industry & Design`.

The project card, filters, and shared detail view are generated from this file. No project-specific HTML or JavaScript is needed.

```json
{
  "id": "unique-lowercase-project-id",
  "title": "",
  "role": "",
  "organization": "",
  "date": "",
  "category": "Robotics & Research",
  "summary": "",
  "metrics": [
    { "label": "", "value": "" }
  ],
  "overview": "",
  "engineering": [
    ""
  ],
  "results": "",
  "skills": [
    ""
  ],
  "thumbnail": "assets/my-project/thumbnail.jpg",
  "heroImage": {
    "src": "assets/my-project/hero.jpg",
    "alt": "Describe what is visible in the project image.",
    "caption": "Short image caption."
  },
  "gallery": [
    {
      "src": "assets/my-project/gallery-1.jpg",
      "alt": "Describe what is visible in this gallery image.",
      "caption": "Short image caption."
    },
    {
      "src": "assets/my-project/gallery-2.jpg",
      "alt": "Describe what is visible in this gallery image.",
      "caption": "Short image caption."
    }
  ]
}
```

Project thumbnails, hero images, and galleries use the matching photographs and diagrams in `assets/`. The `Resume` navigation link opens the embedded PDF section; its open/download link points to `assets/Landon_Zimmerman_Resume.pdf`.

Projects can optionally include a `links` array with `label` and HTTPS `url` values. These are shown as supporting resources in that project's detail view.

## Updating Links

The LinkedIn profile, email, and GitHub links are set in `index.html`. Update them there if your contact details change. The resume links point to `assets/Landon_Zimmerman_Resume.pdf`.
