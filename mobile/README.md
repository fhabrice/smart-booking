# FESTIKIVU — application mobile

Application Android/iOS construite avec **Expo, React Native et Expo Router**.

Le nom affiché de l’application est **FESTIKIVU**. Le slug Expo, le schéma de lien profond, les identifiants natifs et le domaine de déploiement restent inchangés pour éviter de casser les liens et installations existants; leur migration nécessite une configuration séparée.

## Parcours intégrés

- Catalogue public alimenté par `GET /api/services`, recherche, filtres par catégorie et fiches de prestations.
- Authentification Supabase native : création de comptes clients, connexion des comptes client ou prestataire existants, confirmation par lien, réinitialisation du mot de passe et déconnexion. Les inscriptions publiques sont toujours des comptes clients; les prestataires utilisent leur compte existant.
- Sessions persistées dans `expo-secure-store` sur iOS/Android; le build web utilise le stockage navigateur.
- Vérification du jeton Supabase et du rôle côté serveur, puis accès Bearer aux réservations. Les rôles ne sont jamais acceptés depuis le contenu envoyé par l’application.
- Demande de réservation native avec calendrier (aujourd’hui à 24 mois), créneau, coordonnées et moyen Mobile Money préféré; consultation de l’historique et annulation des demandes encore en attente.

Une réservation mobile est une **demande en attente**, pas une confirmation ni un paiement. L’application n’encaisse pas de fonds; l’acompte ne devient payé qu’après vérification par l’administration. Les fonctions de paiement, de messagerie, de création de cérémonies et de gestion prestataire dans l’application ne sont pas incluses.

## Configuration locale

```bash
cd mobile
npm install
cp .env.example .env.local
```

Le fichier `.env.example` contient l’alias de production Vercel du projet. Copiez-le dans `.env.local`, puis renseignez la clé publishable du projet Supabase `tysaqjzawprjxjlsbykh` :

```dotenv
EXPO_PUBLIC_API_URL=https://smart-booking-eosin.vercel.app
EXPO_PUBLIC_WEB_URL=https://smart-booking-eosin.vercel.app
EXPO_PUBLIC_SUPABASE_URL=https://tysaqjzawprjxjlsbykh.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=votre-cle-publishable
```

La clé `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` est publique et intégrée au bundle; elle ne remplace pas les contrôles de rôle côté serveur. **N’y placez jamais** `SUPABASE_SERVICE_ROLE_KEY`, un code administrateur, un mot de passe ou un jeton privé. Pour un appareil physique, l’URL API doit être accessible sur le réseau et ne doit pas être `localhost`.

L’API de production doit aussi avoir `USER_AUTH_ENABLED=true` et ses variables serveur Supabase configurées. Le schéma `supabase-schema.sql` est maintenant appliqué au projet `tysaqjzawprjxjlsbykh` sous la migration `20261211081842_initial_smart_booking_schema`; les 15 tables attendues ont la RLS activée, le trigger crée les profils avec le rôle client par défaut, et les référentiels comptent 12 catégories, 10 villes et 8 types d’événement. Au moment de l’application, le projet ne contenait aucun utilisateur Auth; aucun prestataire ni donnée de test n’a été ajouté. Le `Site URL` est `https://smart-booking-eosin.vercel.app`, et les redirections permises sont `https://smart-booking-eosin.vercel.app/auth/callback` et `smartbooking://auth/callback`. L’environnement du déploiement Vercel READY observé ne listait pas `USER_AUTH_ENABLED`; cette variable n’a pas été ajoutée ni activée. L’intégration de production reste à valider après configuration serveur et tests autorisés de bout en bout.

Toutes les variables `EXPO_PUBLIC_*` sont injectées dans l’app. Pour une compilation cloud EAS, définissez-les dans l’environnement EAS utilisé; `.env.local` sert uniquement au développement local.

## Démarrer et vérifier

```bash
npm run start       # Expo Go / Metro
npm run android     # ouvrir sur un émulateur Android connecté
npm run ios         # nécessite macOS et Xcode pour l’émulateur iOS
npm run web         # aperçu navigateur
npm run typecheck   # contrôle TypeScript
```

Un export Expo Android/iOS n’est pas un APK/IPA installable. Les parcours de connexion, confirmation d’e-mail, autorisations Bearer et réservation doivent être testés sur appareil avec un compte de test autorisé avant de déclarer l’application opérationnelle. Ne créez pas de compte de test ni de réservation dans la base de production sans autorisation explicite.

Le `bundleIdentifier` iOS et l’identifiant Android `cd.smartbooking.rdc` sont provisoires et doivent être confirmés avant la création des fiches Google Play / App Store. Aucun lien de store n’est encore disponible.
