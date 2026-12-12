## ADDED Requirements

### Requirement: Home brand cards show their logo and link
The home Brands section SHALL render one card per brand with a visible logo linked to the brand collection,
keeping the original order, on desktop and mobile and in the EN-CA, FR-CA, EN-US and ES-US locales.

#### Scenario: Visitor sees the brands
- **WHEN** the home page is opened at 375 px or 1440 px
- **THEN** all 13 brand logos are visible and each links to its collection

#### Scenario: A theme sync drops an image reference
- **WHEN** a brand block has no image or no link
- **THEN** `npm run check:home-brands` fails
