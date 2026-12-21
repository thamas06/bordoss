# Certificats

Placez ici le certificat CA de votre base Aiven, sous le nom `aiven-ca.pem`.

Il se télécharge dans la console Aiven, sur la page du service MySQL : **CA certificate**, puis **Download**.

Ce certificat est public : il permet seulement de vérifier que l'on parle bien au serveur Aiven. Vous pouvez le garder dans le dépôt. Le mot de passe de la base, lui, ne va jamais dans le dépôt : il reste dans le fichier `.env` du serveur.
