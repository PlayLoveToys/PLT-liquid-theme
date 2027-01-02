## ADDED Requirements

### Requirement: US city pages declare their language pair
A US city page (`local_page`) on playlovetoys.com SHALL declare, when served in its own language,
`en-US` and `x-default` for `https://playlovetoys.com/pages/location/en-us-<city>` and `es-US` for
`https://playlovetoys.com/es/pages/location/es-us-<city>`, listing only the entries that exist.

#### Scenario: City with both entries
- **WHEN** `/pages/location/en-us-new-york-new-york` or `/es/pages/location/es-us-new-york-new-york` is rendered
- **THEN** both declare the same three alternates, and none points to `/pages/en-us/`

#### Scenario: City with only a Spanish entry
- **WHEN** `/es/pages/location/es-us-akron-ohio` is rendered and no `en-us-akron-ohio` entry exists
- **THEN** it declares `es-US` and `x-default` for itself and no `en-US` alternate

### Requirement: Mismatched-language city URLs stay out of the index
On playlovetoys.com, a US city entry served under the other language's prefix SHALL have no
alternates, SHALL carry `noindex, follow`, and SHALL redirect to the same city in the storefront
language, or to the entry in its own language when the city has no entry in the storefront language.

#### Scenario: English entry under /es
- **WHEN** `/es/pages/location/en-us-new-york-new-york` is rendered
- **THEN** it is noindexed and redirects to `/es/pages/location/es-us-new-york-new-york`

### Requirement: Home and paginated alternates match the canonical
Locale home alternates SHALL have no trailing slash (`https://playlovetoys.com/es`,
`https://playlovetoys.ca/fr`), and the alternates of page 2+ of a listing SHALL carry the same
`?page=N` as its canonical.

#### Scenario: Collection page 2
- **WHEN** `/collections/vibrators?page=2` is rendered
- **THEN** every alternate ends in `/collections/vibrators?page=2`
