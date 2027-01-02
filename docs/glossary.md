# Glossary

One word per thing. Where a word names two things here, the last column says which to write. Agents read this with the code, so a word that means two things in the code is a mistake waiting to happen.

| Word | Means here | Say instead, when you mean the other |
|---|---|---|
| **primitive** | A layout building block: `Stack`, `Cluster`, `Grid` (`src/primitives/`) | For a token tier: **token tier** or "the primitive tier" (`tokens/primitive/`) |
| **tier** | A token tier: primitive → semantic → component (`tokens/`) | For stacking order: **stacking tier** (`--z-modal`, Foundations/Layers) |
| **layer** | A CSS cascade layer (`@layer components`), declared in `src/styles/index.css` | For the architecture: **stack layer**, or name the layer (the map's "five layers" are not in this repo) |
| **unit** | In tests: a unit test (Vitest, `tests/unit/`) | For an exported component, primitive or layout: **export** or **system unit** (the manifest's term) |
| **shell** | `AppShell`: the signed-in frame, in `src/layouts/` | For the example app's frame: **ExampleShell** (`src/examples/`) |
| **registry** | The field registry in `src/app/registries/`: field type to how it edits and displays | Not the shadcn registry (this repo has none). "Block map" for a type-to-component map in a feature |
| **template** | The GitHub template this repo is (Use this template) | For a page layout: **page archetype** or **golden example**. Not "template" alone |
| **archetype** | A kind of page: list, record, form, settings, dashboard (Guides/Page archetypes) | Not a component |
| **golden example** | The reference page for an archetype, in `src/examples/` | Not a component |
| **partition** | The cache key's first part: tenant, then permission scope (`src/app/model/keys.ts`) | Not a disk partition |
| **variant** | A named look of one component (`variant="primary"`) | Not a boolean prop. A boolean is a yes/no fact (`disabled`) |
| **export** | Anything `src/index.ts` exposes | A component is one kind of export |

## Checks

- A new word that a code reader could misread belongs here before it ships.
- The overloaded words above are used in their listed sense only.
