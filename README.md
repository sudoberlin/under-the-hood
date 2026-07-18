# Under the Hood

A reading library for LLM, VLM, and robotics internals. 63 seeded landmark papers
and posts, each linking to the original source, plus a composer that turns plain
text into structured entries.

## Run locally

    npm install
    npm run dev

## Build

    npm run build     # -> dist/
    npm run preview   # serve the build locally

## Deploy

Push to GitHub and import the repo at vercel.com. Framework preset: Vite.
Build `npm run build`, output `dist`. The `api/arxiv.js` serverless function
deploys automatically and powers the "Fetch arXiv" button.

## Adding entries

Open **Add** and paste any of these. Everything omitted is inferred.

Bare arXiv link or id:

    https://arxiv.org/abs/2506.01844

Loose text (first line becomes the title):

    SmolVLA: a vision-language-action model for affordable robotics
    Compact VLA trained on community data, runs on consumer hardware.
    https://arxiv.org/abs/2506.01844

Labeled fields, for full control:

    Title: Genie 3
    Source: DeepMind
    Author: DeepMind Team
    Date: 2025-08-05
    Domain: Embodied AI / Sim
    Tags: World Models, Transformers
    Level: Advanced
    Focus: Research
    URL: https://deepmind.google/discover/blog/
    Summary: An interactive world model...
    Takeaways:
    - Real-time generation at 720p
    - Environment stays consistent over minutes

Pipe shorthand:

    Genie 3 | DeepMind | https://deepmind.google/discover/blog/

## Data

Your additions, edits, deletions, and bookmarks live in `localStorage` for this
browser. Use **Export** in the sidebar to save a JSON copy and **Import** to
restore it elsewhere. Seed entries are in `src/data.js` if you'd rather edit
them directly.
