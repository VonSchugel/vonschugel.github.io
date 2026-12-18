# Shared project layout

A visitor should be able to see one useful task on the profile, try a step, then open the project for context or a full demo. The profile and project page use the same preview. The content lives in `data/projects.json`.

## Start with the task

1. Identify one decision or transformation that a visitor can understand in about ten seconds. For THESUS an agent opens a booking, a person enters a name and the agent checks the receipt.
2. Write the input, action and result as three short steps. A step needs a visible change in the example. Reuse the same names, files or quantities through the sequence.
3. Keep the introduction to a sentence. Explain the problem under **Why it exists**, the visitor's actions under **How it works**, and a concrete constraint or implementation detail under **Know-how**.
4. Add a distinctive mark and illustration. Use a product-specific control when it gives the visitor a meaningful choice. Keep the full application behind a separate action.
5. Run `npm run check` and preview with `npm run preview`. Check every changed route, including the profile, the project map and the directory.

## Add a page

Add an object like this to `data/projects.json`. This fictional example is a template only.

```json
{
  "id": "reading-list",
  "title": "Reading List",
  "description": "Keep a reading queue and return to your last note.",
  "group": "Apps & services",
  "tags": ["Web"],
  "story": {
    "art": "book",
    "tone": "apricot",
    "kind": "Reading queue",
    "task": "Resume an essay",
    "why": "A bookmark shows which essay you opened but loses the question you were asking.",
    "how": "Save a question beside the passage, close the essay and reopen it from your queue.",
    "know": "In this example the note stays in the current browser.",
    "steps": [
      {"label":"Read","actor":"Reader","title":"Essay on truth","value":"Paragraph 5","result":"Passage selected"},
      {"label":"Note","actor":"Reader","title":"Save a question","value":"Which language?","result":"Note saved"},
      {"label":"Resume","actor":"Queue","title":"Essay on truth","value":"Which language?","result":"Paragraph 5 reopened"}
    ]
  }
}
```

The build creates `/projects/reading-list/`, its profile window, project map entry, directory row and sitemap entry. No edits to other pages are required. The profile follows catalog order. Use an existing group to keep the map compact.

Set optional `github` or `demo` to a confirmed public URL. Leave them out when the work is private. Add `notes` objects with a title and description for expandable details. Only use a local `demo` matching `projects/<id>/` if you also supply a dedicated integration in `existingDemo`.

## Change the system

| File | Responsibility |
| --- | --- |
| `scripts/product-page.mjs` | Shared header, introduction, actions, guide, optional examples and links |
| `scripts/product-window.mjs` | Story validation, frame content, controls and accessible static markup |
| `scripts/product-art.mjs` | Custom 24-unit marks, 240 × 210 illustrations and color choices |
| `assets/css/product.css` | Window appearance, shared spacing, movement, map marks and container breakpoints |
| `assets/css/project-page.css` | Responsive page layout, reading sections and example workspaces |
| `assets/js/product-window.js` | Step timing, focus, manual selection, visibility, reduced motion and theme |
| `assets/js/samples.js` | Browser-only dataset export and two transcript views |
| `scripts/product.test.mjs` | Shared behavior and regression checks across the catalog |

### Interaction and depth

Use the bundled Geist family, the existing tea mark and the profile's paper and ink colors. Keep one dark instrument window in the introduction. Give it a single product tint, readable type and layered artwork. Use 44 px touch targets for controls, 160 ms button feedback and 460 ms for changes of position. Each automatic step gets 3.1 seconds. The last state stays visible on the project page. Choosing a project pins it. Choosing a step pauses playback. Pause offscreen, respect reduced motion, and keep the first frame useful without scripts.

The initial set of tints is `lime`, `ice`, `pearl`, `aqua`, `violet` and `apricot`. Start with one of the catalog illustrations, then add the product's own mark to the art registry and draw any task-specific geometry in `glyph`. The player supplies `data-phase` values 0, 1 and 2.

### Preserve dedicated tools

THESUS, Swarm Studio and EIDOS provide their complete interactions from their existing source documents. The builder extracts the demo sections and keeps their relative URLs. If their HTML landmarks change, update the integration and its tests together. The EIDOS report and THESUS console use scoped styles. Keep event listeners inside the relevant tool. The profile does not download their full demo scripts or experiment datasets.

A push to `main` triggers the portfolio's Pages workflow. A review branch leaves the public deployment unchanged.

