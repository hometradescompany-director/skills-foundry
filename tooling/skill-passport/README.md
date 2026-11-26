# Foundry Skill Passport

A dependency-free local inspection utility for portable skill files. Run with Node.js 22:

    node tooling/skill-passport/passport.mjs ./SKILL.md
    node --test tooling/skill-passport/passport.test.mjs

Compare SHA-256 against an independently trusted publisher digest. The receipt reports byte length and superficial frontmatter observations, not YAML validity, publisher identity, licensing, compatibility or safety. No skill is executed or uploaded. Do not share receipts if even a fingerprint of your private file is sensitive.

Commercial integration follow-up: link a reviewed downloadable utility from the existing free starter skill page, provide a publisher digest from the release pipeline, and preserve the private MCP payload boundary. Reconcile the current commercial deployment branch before changing storefront routes.
