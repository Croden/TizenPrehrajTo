# Vydávání

Postup platí pro dokončenou a otestovanou změnu, pokud uživatel vydání neodložil. Při pouhé kontrole použij `npm run test:all` a `npm run test:packages`. Tyto příkazy nic nepublikují.

1. Zkontroluj pracovní strom, ověř testy a doplň [historii změn](../CHANGELOG.md).
2. Zvyš verzi v `package.json` i v metadatech kořenového balíčku v `package-lock.json`. Lze použít `npm version X.Y.Z --no-git-tag-version`.
3. Sestav `npm run build:all`. Zkontroluj vygenerovaný `dist/userScript.js`, `prehrajto-lg.ipk` a podepsaný `prehrajto-android.apk`. Pro Android vždy používej původní podpisový klíč. Verze, kód i obě instalace musí patřit k témuž vydání.
4. Přidej jen související soubory včetně tří výstupů, ověř výběr přes `git diff --cached --stat` a vytvoř commit `vX.Y.Z: stručný popis`.
5. Vytvoř lehký tag `git tag vX.Y.Z` přímo na tomto commitu a nahraj obojí příkazem `git push origin main vX.Y.Z`.
6. Spusť `npm run purge`. Ověř **obsah** obou souborů z jsDelivr. Verzi i celý skript lze porovnat s lokálním vydáním následujícími příkazy.

```bash
set -o pipefail
cdn=https://cdn.jsdelivr.net/gh/Croden/TizenPrehrajTo@main
curl -fsS "$cdn/package.json" | cmp - package.json
curl -fsS "$cdn/dist/userScript.js" | cmp - dist/userScript.js
```

Pokud CDN ještě vrací starou verzi, po chvíli zopakuj purge a obě porovnání. Při vydání 1.13.1 vrátila CDN po úspěšném požadavku na vyprázdnění cache starý obsah.

[Platformy a instalace](platformy.md) · [Průvodce vývojem](README.md)
