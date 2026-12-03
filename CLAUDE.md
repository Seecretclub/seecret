# Seecret · règles permanentes

## Design : nombre d'or partout (règle verrouillée par Gabriel)

Toute proportion visible suit le nombre d'or (φ = 1,618), sur ordinateur comme sur téléphone :

- **Colonnes** : 1 / 1,618 (ou 38,2 % / 61,8 %).
- **Espacements, marges, hauteurs fixes** : suite de Fibonacci uniquement : 3, 5, 8, 13, 21, 34, 55, 89, 144, 233 px.
- **Tailles de texte** : échelle √φ à partir de 16 px : 12,58 · 14,18 (16/φ^¼) · 16 · 20,35 · 25,9 · 32,9 · 41,9 · 53,3 · 67,8 · 86,3 px.
- **Formats** : photos et cartes au rectangle d'or (1,618/1 ou 1/1,618) ; fenêtres de l'immeuble 1/1,618, lucarnes 1/1,272 (√φ).
- **Lignes d'or de l'écran** : un texte important se pose à 38,2 % ou 61,8 % de la hauteur.
- **Durées et rythmes** : 0,236 s, 0,382 s, 0,618 s, 1,618 s, 2,618 s… ; délais de JS en nombres de Fibonacci (144, 233, 377, 987 ms).
- Exceptions admises : une durée demandée explicitement (ex. « 3 s » de flou sur l’avant-première) ; sur téléphone, l’immeuble ne dépasse pas la moitié de l’écran pour que le texte de l’étape reste toujours visible dessous (validé par Gabriel, ne pas agrandir).

## Autres règles de l'accueil

- Aucun numéro d'étape nulle part (pas de 01, 02…).
- Les animations démarrent quand l'utilisateur arrive sur leur bloc, pas avant ; une boucle ne tourne que dans le bloc à l'écran et repart de zéro à chaque arrivée.
- Sur téléphone : une étape = un écran, calage doux sur chaque étape, texte au premier plan sous l'immeuble.
- Tout changement visuel est montré (captures ou vidéo) avant d'être mis en ligne.
