# Guldfælden — Pixel RPG & Matematik-Dashboard

Et retro pixel-art turbaseret rollespil bygget til matematikundervisning (6.–9. klasse), som gør **eksponentiel vækst**, **sandsynlighed/forventningsværdi** og **dark patterns** håndgribelige for elever.

## Sådan udgiver du på GitHub Pages (automatisk)

Projektet indeholder en færdig GitHub Actions-opsætning (`.github/workflows/deploy-pages.yml`), der automatisk bygger og udgiver spillet, hver gang du synkroniserer fra AI Studio til GitHub:

1. Synkronisér projektet til dit GitHub-repository via **GitHub-ikonet** i værktøjslinjen i AI Studio.
2. Åbn dit repository på GitHub og gå til **Settings → Pages**.
3. Under **Build and deployment → Source** vælger du **GitHub Actions**.
4. Efter ca. 1 minut er spillet live på `https://<dit-brugernavn>.github.io/<dit-repository>/` — og opdaterer automatisk ved hver ny synkronisering.

## Lokal udvikling

```bash
npm install
npm run dev
```
