# Editing Marqicci project websites

Start with the shared layout in [PROJECTS.md](PROJECTS.md) for every project page or profile preview. Open the catalog and inspect the product's actual workflow before writing copy or drawing the interaction.

- Put shared improvements in the renderer, player, artwork or shared styles first. Rebuild all project routes and the profile together.
- Give a new project a catalog story and a distinctive illustration. Keep code that only one product needs in its demo. Preserve existing URLs, functionality, public links and deep links.
- Use fictional or explicitly public data. Keep local files, private source links, credentials and real customer examples out of the generated pages.
- Check keyboard, touch, narrow screens, light and dark themes, reduced motion and the no-script reading path. Run `npm run check` before handing over the change.
- Commit regenerated `index.html` and `sitemap.xml` with their sources when they change. Keep `dist/` untracked.

