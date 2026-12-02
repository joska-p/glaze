# glaze — Charte de code (v0, à valider)

- **Responsabilité unique** : un module se décrit en une phrase sans « et ».
- **Un seul niveau d'abstraction par fonction** : une fonction orchestre (appelle des étapes nommées) ou exécute (détails bas niveau), jamais les deux.
- **Nommage** : uniquement les termes du glossaire, pas d'abréviations, des verbes pour les actions, des noms pour les valeurs.
- **Fonctions courtes**, peu de paramètres (un objet au-delà de trois).
- **Les commentaires disent le pourquoi**, jamais le quoi.
- **Dépendances à sens unique**, vérifiées par l'outillage et non par la discipline.
- **Pas d'abstraction pour un besoin hypothétique.**
- **Aucune décision implicite** : tout choix non trivial est consigné.
- **Les valeurs qui changent à chaque frame ne passent jamais par l'état React.**
