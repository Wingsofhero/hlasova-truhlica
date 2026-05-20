# Zverejnenie webovej appky

Odporucany rychly setup pre tento MVP je Render Web Service.

## Render

1. Nahraj projekt do GitHub repozitara.
2. V Renderi vytvor `New Web Service`.
3. Vyber repozitar a ako root directory nastav `voice-chest-app`.
4. Pouzi:
   - Build command: `npm install && npm run build`
   - Start command: `node server.js`
   - Health check path: `/health`
5. Pridaj environment variable:
   - `DATA_DIR=/var/data`
6. Pridaj persistent disk:
   - Mount path: `/var/data`
   - Size: `1 GB`

Render potom vytvori verejnu URL typu:

```text
https://hlasova-truhlica.onrender.com
```

## Dolezite

Bez persistent disku sa reporty a zvukove subory po redeployi alebo restarte stratia. Pre realne pouzitie neskor presunieme data do databazy a audio do object storage.

## Ak deploy pada s `command not found`

Ak v logu vidis:

```text
Running '1'
/bin/sh: line 1: 1: command not found
```

znamena to, ze Render ma v nastaveniach sluzby zly `Start Command`. V dashboarde ho treba prepisat na:

```text
node server.js
```

Subory `package.json`, `render.yaml` a `Procfile` su nastavene spravne, ale rucne nastavene pole v existujucej Render sluzbe moze mat prednost.
