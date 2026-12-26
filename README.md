# Sổ điểm

Personal grade tracker for phones. Vite + TypeScript, Firebase (Auth, Firestore), GitHub Pages.
The interface is in Vietnamese; the code is in English.

    npm install
    npm run dev    # without a Firebase config this runs on in-memory data
    npm test
    npm run build

Setup and deployment: [docs/SETUP.md](docs/SETUP.md).

## Branch names

`<type>/<short-description>`, lowercase English, words joined by `-`.
Types: `feat`, `fix`, `docs`, `refactor`, `test`, `style`, `chore`, `build`, `ci`.
One branch per piece of work, for example `fix/gpa-rounding`.

## Versioning

`MAJOR.MINOR.PATCH`, raised in the same branch as the change, once per branch, by its largest change:

| Change | Raise |
|---|---|
| Old data or backup files stop working | MAJOR |
| `feat/` | MINOR |
| `fix/` | PATCH |
| `docs/`, `test/`, `style/`, `refactor/`, `chore/`, `build/`, `ci/` | none |

    npm version minor --no-git-tag-version   # or patch, major

Then add a line at the top of [docs/VERSIONS.md](docs/VERSIONS.md). A test fails if the two disagree.
The number is shown at the bottom of the Settings screen.
