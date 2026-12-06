# Finding Christ Through a Convert’s Eyes

A small interactive scrapbook website for the Creative Discipleship Project. It combines Miranda’s photos and milestone notes with Book of Mormon passages, reflection questions, small invitations, and her testimony.

The visual system now uses the supplied palette with teal as the main color: teal green `#53A373`, leaf green `#B6D693`, pink `#FF8BB4`, lavender `#8C93C7`, and orange `#FD8326`. Yellow has been removed. Headings use Corben, body text uses Helvetica Neue, and handwritten accents request The Poet with a cursive fallback if that font is not installed.

The page uses a small number of scrapbook details around Miranda’s own photos and milestones. Story cards use a consistent two-column layout on desktop and one column on phones; the friend photos form a tidy grid. Captions and labels name the actual moments in her story. Photos and stickers respond to hover, and the remaining movement is reduced for visitors who prefer reduced motion.

## Run the full-stack project

1. Unzip the project.
2. Open a terminal in the `creative-discipleship-site` folder.
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000` in a browser.

The Express server hosts the site and serves the story data from `/api/topics` and the two interactive question pages from `/api/questions`. The browser code is in `public/`, story and question text are in `data/`, and the photos are in `public/images/`. No database, account, or visitor tracking is used.

`preview.html` is a standalone, self-contained preview. Open it directly in a browser; it includes compressed copies of the photos so it does not need the server.

## Personalize before submitting

The story copy uses the milestone facts provided so far: first BYU visit and growing interest, preparing for church around baptism, meeting missionaries, baptism, first visits to the Conference Center and General Conference, and first temple visit. Please adjust any caption or reflection that does not match your memory. Scripture descriptions are brief paraphrases paired with their references.
