# Sidi Ghanem directory publishing checks

SidiGhanem.com is an independent directory. Avoid municipal, supplier or official representative claims. Arabic is the default, with separate French and English editions. Keep existing public URLs including the French establishment prefix and the English documentation URL.

## Build and check

Run these commands from the repository root with Node.js and Python 3 available. Only the audit needs lxml.

```sh
node scripts/build-professional-profiles.cjs
python3 -m pip install lxml
python3 scripts/check-seo.py
```

The profile generator preserves the approved pages and runs the SEO pass across every language, including the approved templates. To refresh existing HTML without recreating profiles, run `python3 scripts/seo.py`. Review the changes to public files before deployment. Keep the catalogue, directory cards, category lists and all three sitemaps in sync when changing inventory. The SEO pass rejects inconsistent membership or alternate links. The current profile workflow also checks the fixed inventory size. Update that assertion when intentionally adding listings.

## Identity and accuracy

- The canonical origin is https://sidighanem.com. Keep the trailing slash on directory paths. Use a distinct page ID per language and one business ID derived from the Arabic profile. Only the establishment owns its external business URL.
- Use only listed facts in structured data. Leave out inferred legal names, guessed services, prices, reviews, entrance claims and unverified opening times. Keep split schedules separate and handle appointments in the visible text.
- A map marker is not a verified entrance. District geometry is from OpenStreetMap under ODbL. Keep all provider attributions. Do not copy approximate points, pending positions or third-party map estimates into geographic markup.
- The sitemap index separates main pages, categories and establishments. Keep saved views, previews and map utilities outside it with noindex. Ensure Arabic, French, English and x-default links agree on each page and in XML.
- The SEO check verifies structure. It cannot certify facts, rankings, eligibility for a search feature or external website availability.

## After DNS connection

Check TLS and the actual hostname for all three languages. Verify that HTTP, www and the temporary host resolve or redirect as intended without losing paths. Confirm that the public domain serves robots.txt and sitemap.xml, inspect a sample of each page type in Google Search Console and submit the sitemap index once ownership is verified. Test the sourcing mailbox separately. Forms compose a message in the visitor’s mail app.
