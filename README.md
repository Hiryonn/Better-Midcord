# Better Midcord

*(anciennement Better Midcord Studio)*

Crée tes **cadres d'avatar**, tes **nameplates** et tes **thèmes** pour [Midcord](https://github.com/Hiryonn/Ednid-Chat), puis échange-les avec tes amis sous forme de fichiers.

Logiciel de la suite **Ednid Factory** : il s'installe et se met à jour depuis le launcher.

## Ce qu'on peut faire

- **Cadres** (`.mcframe`) : le dessin autour de ton avatar, animé ou non.
- **Nameplates** (`.mcplate`) : le décor derrière ton pseudo, que tes amis voient dans leurs messages privés et la liste des membres.
- **Thèmes** (`.theme.css`) : les couleurs de Midcord, la police, l'arrondi des coins, une image de fond et du CSS perso.

Trois façons de créer :

1. **Modèles à remixer** : les 16 cadres et 16 nameplates de Midcord, à ouvrir et modifier.
2. **Éditeur de calques** : anneaux, formes (étoile, cœur, fleur, oreille de chat, couronne, lune, sapin…), émojis et textes, particules (étoiles, pétales, neige, bulles, pluie, lucioles, lettres façon Matrix…), dégradés, lueur, flou et animations (tourne, pulse, flotte, scintille, orbite…).
3. **Importer une image** : un PNG, WebP ou GIF dessiné ailleurs. Seul, un GIF reste animé dans Midcord.

Aperçu en direct comme dans Midcord : carte de profil, message, liste des membres, messages privés et barre du bas, avec ton avatar si tu veux.

Raccourcis : glisser pour déplacer, flèches pour ajuster (Maj pour aller plus vite), Suppr pour effacer, Ctrl+D pour dupliquer, Ctrl+Z / Ctrl+Y pour annuler / rétablir. On peut aussi glisser-déposer un fichier `.mcframe`, `.mcplate` ou `.theme.css` sur la fenêtre pour l'ouvrir.

## Utiliser une création dans Midcord

- **Cadre ou nameplate** : Midcord → Paramètres → Mon profil → Personnalisation → **Importer un cadre** ou **Importer une nameplate**. Le fichier est mis en ligne avec ton profil : tout le monde voit ton cadre sur toi.
- **Thème** : bouton **Installer dans Midcord** du studio, puis Midcord → Paramètres → Thèmes et plugins → active le thème. Ou envoie le `.theme.css` à un ami : il le met dans son dossier des thèmes.

## Format des fichiers

Un `.mcframe` ou un `.mcplate` est un fichier JSON :

```json
{
  "format": "midcord-frame",
  "version": 1,
  "name": "Mon cadre",
  "author": "Moi",
  "svg": "<svg …>…</svg>",
  "image": "data:image/gif;base64,…",
  "project": { "type": "frame", "layers": [ … ] }
}
```

- `svg` : le dessin. Un cadre fait 100 × 100 ; l'avatar est le cercle de rayon 38 au centre. Une nameplate fait 240 × 48, calée à droite.
- `image` (facultatif) : une image seule, gardée telle quelle pour qu'un GIF reste animé.
- `project` : les calques, pour pouvoir rouvrir et modifier la création dans le studio.

Un thème du studio est un `.theme.css` Better Midcord normal. Il contient en plus une ligne `/* @studio … */` qui permet de le rouvrir dans le studio.

## Développer

```bat
npm install
npm start
```

`construire-exe.bat` construit le logiciel dans `dist\win-unpacked`. Publier une version : `publier-logiciel.bat` (ou un tag `v1.2.3`), le workflow `.github/workflows/release.yml` publie `Better-Midcord-win.zip`.
