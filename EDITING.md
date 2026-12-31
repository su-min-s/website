# How to edit the website

You need a free GitHub account that has been added to this repository. If GitHub offers to "fork" the repository when you try to edit, you haven't been added yet.
Everything below happens on github.com, in this repository.

To save, click **Commit changes**, keep **Commit directly to the main branch** selected, and click **Commit changes** again. Changes appear on the website a few minutes later. If you still see the old page after 10 minutes, refresh it.

**You can't break the site with a typo.** If something is wrong, the website stays as it was. See [If something goes wrong](#if-something-goes-wrong).

Everything here is public, including older versions. Don't upload anything private. Phone photos can record where they were taken. When you share a photo from your phone, turn off the location option first.

## Add a paper

1. If you have a figure, open [`content/publication-figures`](content/publication-figures) and choose **Add file > Upload files**. Do this first.
2. Open [`content/publications.yaml`](content/publications.yaml) and click the pencil.
3. Copy this block to the top of the list, above the newest paper, and change the text:

   ```yaml
   - title: "TopoFormer: a neural network for protein solubility"
     authors: "First Author, Second Author, and Seonah Kim"
     journal: "Digital Discovery"
     details: "5, 4512-4526"
     year: 2026
     link: "https://doi.org/10.1039/d6dd00219f"
     figure: "topoformer.png"
     tags: [machine learning, solvent]
   ```

4. Click **Commit changes**.

Keep the quotation marks and the spaces at the start of each line. `details`, `figure` and `tags` are optional: delete the line if you don't need it. For a paper that is accepted but not out yet, write `details: "accepted"`. Papers are numbered automatically.

## Add a person

1. Open [`content/team/photos`](content/team/photos) and upload a photo, for example `ada-example.jpg`. A square photo works best.
2. Open [`content/team/_template.md`](content/team/_template.md) and click **Copy raw file**, the two small squares at the top right. Don't select the text with the mouse: GitHub shows it as a table, and a copied table won't work.
3. Go back to [`content/team`](content/team), choose **Add file > Create new file** and name it like `ada-example.md`.
4. Paste, change the text and commit.

## Move someone to alumni

Open their file in [`content/team`](content/team), click the pencil and change these lines. Most files don't have a `now` line yet, so add it under `years`:

```yaml
status: alumni
years: "2022.5 - 2026.8"
now: "Scientist at Example Lab"
```

`now` is the text in the First Appointment column. You can leave the rest; the alumni table doesn't show it.

## Post news

1. Open [`content/news/photos`](content/news/photos) and upload your photos. Use names without spaces, like `group-outing-1.jpg`.
2. Open [`content/news/_template.md`](content/news/_template.md) and click **Copy raw file**, as for a new person.
3. Go back to [`content/news`](content/news), choose **Add file > Create new file** and name it with the date and a short title, like `2026-09-03-group-outing.md`. The words after the date become the web address.
4. Paste, change the text and commit.

`cover` is the small picture in the news list. `photos` are shown together below the text. Delete either one if you don't need it. To put a picture inside the text, write `![](photos/group-outing-1.jpg)` on a line of its own.

## Change other text

| Page | File |
|---|---|
| Home, top text | [`content/pages/home.md`](content/pages/home.md) |
| Research, top text | [`content/pages/research.md`](content/pages/research.md) |
| Research topics | [`content/research/`](content/research/) |
| Seonah Kim | [`content/pages/seonah-kim.md`](content/pages/seonah-kim.md) |
| Resources | [`content/resources.yaml`](content/resources.yaml) |
| Join | [`content/pages/join.md`](content/pages/join.md) |

To update the CV, upload the new PDF to `public/files` and change the CV link in `content/pages/seonah-kim.md` to `/files/your-file-name.pdf`.

## If something goes wrong

Open the **Actions** tab. A green tick means your change is live. A red cross means nothing was published. Click it, then **Check and build**, to see which file and line to fix, for example:

```
content/publications.yaml, line 14
  The text after "title:" contains a colon, so it needs straight quotation marks around it.
```

Fix that line and commit again.

**To undo a change,** open the file, click **History** and open the earlier version. Click **Copy raw file**, then edit the current file and paste over everything.

**To remove a person or post,** open their file, click the **⋯** menu at the top right and choose **Delete file**.

## For whoever looks after the code

You need Node 22.23.4 or newer. Run `npm install` once, then `npm run dev` to see the site at http://localhost:4321. `npm run check` looks for mistakes in the content and `npm test` tests the checker.
