# Packliste

Packlisten für Familienreisen. Produkte einmal anlegen, Reise mit Dauer und Mitreisenden anlegen, die Mengen werden vorgeschlagen. Abhaken am Computer oder auf dem Handy.

Alles bleibt im Browser auf deinem Gerät. Es gibt keinen Server und kein Konto.

## Auf dem Computer

1. Die Adresse der App in Chrome oder Edge öffnen.
2. In der Adressleiste auf das Symbol „App installieren“ klicken. Danach startet die Packliste wie ein eigenes Programm, auch ohne Internet.

## Auf dem iPhone

1. In der Reise am Computer auf „Aufs Handy senden“ klicken.
2. Den QR-Code mit der iPhone-Kamera scannen oder den Link schicken. Die Liste öffnet sich in Safari und lässt sich abhaken.
3. Für schnellen Zugriff: in Safari Teilen → Zum Home-Bildschirm.

Safari und die Home-Bildschirm-App haben getrennte Speicher. Siehst du in der Home-Bildschirm-App eine Liste nicht, kopiere den Link und tippe dort auf „Link einfügen“.

Ändert sich die Liste am Computer, einfach neu senden. Häkchen auf dem Handy bleiben erhalten.

## Sicherung

Unter „Sicherung“ lädst du eine Datei `packliste-sicherung-JJJJ-MM-TT.json` herunter. Leg sie in einen Cloud-Ordner. Mit „Sicherung laden“ holst du alles zurück, auch auf einem anderen Computer. Nach 30 Tagen ohne Sicherung erinnert die Seitenleiste daran.

Die Daten hängen an der Adresse der App. Ändert sich die Adresse, vorher eine Sicherung machen.

## Entwickeln

```
npm install
npm run dev      # http://localhost:5173/packliste/
npm test
npm run build
```

Icons neu erzeugen: `node scripts/make-icons.mjs`

Veröffentlicht wird über GitHub Pages: jeder Push auf `main` testet, baut und veröffentlicht (`.github/workflows/pages.yml`). In den Repository-Einstellungen unter Pages muss als Quelle „GitHub Actions“ gewählt sein.
